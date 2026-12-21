import { useEffect, useMemo, useRef, useState } from 'react';
import styles from './RevenueChart.module.css';

// trend: [{ ym: '2026-07', total: 1234 }, ...] oldest -> newest (verified payments per month)
// change: optional % vs last month. If omitted, it is computed from the last two months.

const DEFAULT_W = 640;
const H = 190;
const PL = 46;
const PR = 14;
const PT = 12;
const PB = 26;
const TICKS = 4;

const pesoFull = (n) => `₱${Math.round(Number(n) || 0).toLocaleString('en-PH')}`;
const pesoShort = (n) => {
  if (n >= 1e6) return `₱${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `₱${+(n / 1e3).toFixed(1)}K`;
  return `₱${n}`;
};
const monShort = (ym) => new Date(`${ym}-01T00:00:00`).toLocaleDateString('en-PH', { month: 'short' });
const monLong = (ym) => new Date(`${ym}-01T00:00:00`).toLocaleDateString('en-PH', { month: 'short', year: 'numeric' });

function niceScale(max) {
  const m = max > 0 ? max : 1000;
  const pow = 10 ** Math.floor(Math.log10(m / TICKS));
  let step = pow;
  for (const k of [1, 2, 2.5, 5, 10]) {
    step = k * pow;
    if (step * TICKS >= m) break;
  }
  return { step, top: step * TICKS };
}

// Same smooth curve as the reference (control points at the middle x of each segment).
function curve(pts) {
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C${cx},${p0.y} ${cx},${p1.y} ${p1.x},${p1.y}`;
  }
  return d;
}

export default function RevenueChart({ trend = [], change, loading = false, title = 'Revenue Performance', style }) {
  const [hover, setHover] = useState(null);
  const [W, setW] = useState(DEFAULT_W);
  const wrapRef = useRef(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => setW(Math.max(280, Math.round(el.clientWidth)));
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const rows = useMemo(() => (trend || []).map((r) => ({ ym: r.ym, total: Number(r.total) || 0 })), [trend]);

  const model = useMemo(() => {
    if (rows.length === 0) return null;
    const { step, top } = niceScale(Math.max(...rows.map((r) => r.total)));
    const plotW = W - PL - PR;
    const plotH = H - PT - PB;
    const n = rows.length;
    const pts = rows.map((r, i) => ({
      ...r,
      x: PL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW),
      y: PT + plotH - (r.total / top) * plotH,
    }));
    const line = n === 1 ? `M${PL},${pts[0].y} L${W - PR},${pts[0].y}` : curve(pts);
    const last = n === 1 ? { x: W - PR } : pts[n - 1];
    const first = n === 1 ? { x: PL } : pts[0];
    const area = `${line} L${last.x},${H - PB} L${first.x},${H - PB} Z`;
    return { pts, line, area, step, top };
  }, [rows, W]);

  const total = rows.reduce((t, r) => t + r.total, 0);
  const pct = change !== undefined && change !== null
    ? change
    : rows.length >= 2 && rows[rows.length - 2].total > 0
      ? Math.round(((rows[rows.length - 1].total - rows[rows.length - 2].total) / rows[rows.length - 2].total) * 100)
      : null;
  const up = pct !== null && pct >= 0;

  const onMove = (e) => {
    if (!model || model.pts.length < 2) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    model.pts.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(model.pts[best].x - x)) best = i; });
    setHover(best);
  };

  const active = model && hover !== null ? model.pts[hover] : null;
  const labelEvery = rows.length > 8 ? 2 : 1;

  return (
    <section className={styles.card} style={style}>
      <header className={styles.head}>
        <div>
          <h2>{title}</h2>
          {rows.length > 0 && <small>{monLong(rows[0].ym)} – {monLong(rows[rows.length - 1].ym)} · verified payments</small>}
        </div>
        <div className={styles.figure}>
          <b>{loading ? '—' : pesoFull(total)}</b>
          {pct !== null && !loading && (
            <span className={up ? styles.up : styles.down}>{up ? '+' : '−'}{Math.abs(pct)}% vs last month</span>
          )}
        </div>
      </header>

      {loading && !model && <p className={styles.empty}>Loading...</p>}
      {!loading && !model && <p className={styles.empty}>No verified payments yet. Revenue will appear here once payments are verified.</p>}

      <div ref={wrapRef} className={styles.plot} style={{ display: model ? undefined : 'none' }}>
        {model && (
          <>
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" onPointerMove={onMove} onPointerLeave={() => setHover(null)}
              aria-label={`${title}: ${pesoFull(total)} in total, from ${monLong(rows[0].ym)} to ${monLong(rows[rows.length - 1].ym)}`}>

              {Array.from({ length: TICKS + 1 }, (_, i) => {
                const y = PT + ((H - PT - PB) / TICKS) * (TICKS - i);
                return (
                  <g key={i}>
                    <line x1={PL} x2={W - PR} y1={y} y2={y} className={styles.grid} />
                    <text x={PL - 8} y={y + 4} textAnchor="end" className={styles.tick}>{i === 0 ? '₱0' : pesoShort(model.step * i)}</text>
                  </g>
                );
              })}

              {/* flat tint, no gradient (like the reference) */}
              <path d={model.area} className={styles.area} />
              <path d={model.line} className={styles.line} />

              {active && <line x1={active.x} x2={active.x} y1={PT} y2={H - PB} className={styles.cursor} />}

              {/* data dots */}
              {model.pts.map((p, i) => (
                <circle key={p.ym} cx={p.x} cy={p.y} r={i === hover ? 5.5 : 3.5}
                  className={i === hover ? styles.dotActive : styles.dot} />
              ))}

              {model.pts.map((p, i) => (i % labelEvery === 0 || i === model.pts.length - 1) && (
                <text key={`l${p.ym}`} x={p.x} y={H - 8} textAnchor="middle" className={styles.tick}>{monShort(p.ym)}</text>
              ))}
            </svg>

            {active && (
              <div className={styles.tip} style={{ left: active.x, top: active.y }}>
                <small>{monLong(active.ym)}</small>
                <b>{pesoFull(active.total)}</b>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import styles from './RevenueChart.module.css';

// trend: [{ ym: '2026-07', total: 1234 }, ...] oldest -> newest (verified payments per month)
// change: optional % vs last month. If omitted, it is computed from the last two months.

const DEFAULT_W = 640;
const H = 190;          // fixed height: the chart stays compact on any screen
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
const clamp = (v) => Math.min(H - PB, Math.max(PT, v));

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

// Smooth line through the points (Catmull-Rom converted to Bezier curves).
function curve(pts) {
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    d += ` C${p1.x + (p2.x - p0.x) / 6},${clamp(p1.y + (p2.y - p0.y) / 6)} ${p2.x - (p3.x - p1.x) / 6},${clamp(p2.y - (p3.y - p1.y) / 6)} ${p2.x},${p2.y}`;
  }
  return d;
}

export default function RevenueChart({ trend = [], change, loading = false, title = 'Revenue Performance', style }) {
  const gid = useId().replace(/:/g, '');
  const [hover, setHover] = useState(null);
  const [W, setW] = useState(DEFAULT_W);
  const wrapRef = useRef(null);

  // Draw at the real width so the text is never stretched and the height stays fixed.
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
              <defs>
                <linearGradient id={`fill${gid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.45" />
                  <stop offset="60%" stopColor="#7e22ce" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`stroke${gid}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#c084fc" />
                </linearGradient>
              </defs>

              {Array.from({ length: TICKS + 1 }, (_, i) => {
                const y = PT + ((H - PT - PB) / TICKS) * (TICKS - i);
                return (
                  <g key={i}>
                    <line x1={PL} x2={W - PR} y1={y} y2={y} className={styles.grid} />
                    <text x={PL - 8} y={y + 4} textAnchor="end" className={styles.tick}>{i === 0 ? '₱0' : pesoShort(model.step * i)}</text>
                  </g>
                );
              })}

              <path d={model.area} fill={`url(#fill${gid})`} />
              <path d={model.line} fill="none" stroke={`url(#stroke${gid})`} strokeWidth="2.5" strokeLinecap="round" className={styles.line} />

              {model.pts.map((p, i) => (i % labelEvery === 0 || i === model.pts.length - 1) && (
                <text key={p.ym} x={p.x} y={H - 8} textAnchor="middle" className={styles.tick}>{monShort(p.ym)}</text>
              ))}

              {active && (
                <g>
                  <line x1={active.x} x2={active.x} y1={PT} y2={H - PB} className={styles.cursor} />
                  <circle cx={active.x} cy={active.y} r="4.5" className={styles.dot} />
                </g>
              )}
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
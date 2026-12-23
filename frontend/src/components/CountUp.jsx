import { useEffect, useRef, useState } from 'react';

export default function CountUp({ value }) {
  const text = String(value);
  const target = Number(text.replace(/[^0-9.]/g, '')) || 0;
  const [n, setN] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(target); return undefined; }
    const start = from.current;
    let frame, t0;
    const tick = (t) => {
      t0 ??= t;
      const k = Math.min(1, (t - t0) / 900);
      from.current = start + (target - start) * (1 - (1 - k) ** 3);
      setN(from.current);
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  if (!/\d/.test(text)) return text;
  const digits = text.includes('.') ? 2 : 0;
  const prefix = text.startsWith('₱') ? '₱' : '';
  return prefix + n.toFixed(digits);
}

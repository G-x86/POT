import { useEffect, useState } from 'react';

const reduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts from 0 to `target`, easing out, after an optional delay. */
export default function useCountUp(target, { duration = 1400, delay = 0 } = {}) {
  const [value, setValue] = useState(reduced() ? target : 0);

  useEffect(() => {
    if (reduced()) {
      setValue(target);
      return undefined;
    }
    let frame = 0;
    let start = 0;
    const tick = (now) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    const timer = setTimeout(() => {
      frame = requestAnimationFrame(tick);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [target, duration, delay]);

  return value;
}

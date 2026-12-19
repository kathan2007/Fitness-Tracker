import { useEffect, useState } from 'react';

/**
 * Smooth number count-up animation for dashboard & report metrics.
 * Respects `prefers-reduced-motion: reduce`.
 */
export function useCountUp(target, duration = 650) {
  const [value, setValue] = useState(Number(target) || 0);

  useEffect(() => {
    const end = Number(target) || 0;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setValue(end);
      return;
    }

    let rafId = 0;
    const startVal = value;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(startVal + (end - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return value;
}

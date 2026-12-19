import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Custom 3D Tilt hook using pure CSS 3D transforms (perspective, rotateX, rotateY, translateZ).
 * Tracks cursor or touch position and updates glare highlight CSS coordinates.
 * Respects `prefers-reduced-motion: reduce`.
 */
export function useTilt({ maxTilt = 10, scale = 1.02, popZ = 14 } = {}) {
  const ref = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  const applyTilt = useCallback(
    (clientX, clientY) => {
      const el = ref.current;
      if (!el || reducedMotion) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const relX = (clientX - rect.left) / rect.width;
      const relY = (clientY - rect.top) / rect.height;

      const rotateY = (relX - 0.5) * (maxTilt * 2);
      const rotateX = (0.5 - relY) * (maxTilt * 2);

      el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(
        2
      )}deg) translateZ(${popZ}px) scale3d(${scale}, ${scale}, 1)`;
      el.style.setProperty('--glare-x', `${(relX * 100).toFixed(1)}%`);
      el.style.setProperty('--glare-y', `${(relY * 100).toFixed(1)}%`);
      el.style.setProperty('--glare-opacity', '1');
    },
    [maxTilt, popZ, reducedMotion, scale]
  );

  const resetTilt = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px) scale3d(1, 1, 1)';
    el.style.setProperty('--glare-opacity', '0');
  }, []);

  const tiltProps = {
    ref,
    onMouseMove: (e) => applyTilt(e.clientX, e.clientY),
    onMouseLeave: resetTilt,
    onTouchMove: (e) => {
      const t = e.touches?.[0];
      if (t) applyTilt(t.clientX, t.clientY);
    },
    onTouchEnd: resetTilt,
    style: {
      transformStyle: 'preserve-3d',
      transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
    },
  };

  return tiltProps;
}

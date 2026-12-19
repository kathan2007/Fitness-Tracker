import React, { useEffect, useState } from 'react';

/**
 * Floating 3D parallax shapes behind all screens.
 * Moves gently with pointer position and respects `prefers-reduced-motion`.
 */
export function ParallaxBackground() {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const handleMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 24;
      const ny = (e.clientY / window.innerHeight - 0.5) * 24;
      setOffset({ x: nx, y: ny });
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div
        className="absolute -top-24 -left-20 w-96 h-96 rounded-full blur-3xl opacity-25 animate-float-slow"
        style={{
          background: 'var(--hero-accent)',
          transform: `translate3d(${offset.x * 0.6}px, ${offset.y * 0.6}px, 0)`,
        }}
      />
      <div
        className="absolute top-1/3 -right-24 w-[28rem] h-[28rem] rounded-full blur-3xl opacity-20"
        style={{
          background: '#2563EB',
          transform: `translate3d(${-offset.x * 0.8}px, ${-offset.y * 0.8}px, 0)`,
          transition: 'transform 220ms ease-out',
        }}
      />
      <div
        className="absolute -bottom-28 left-1/4 w-80 h-80 rounded-full blur-3xl opacity-20"
        style={{
          background: '#F97316',
          transform: `translate3d(${offset.x * 0.4}px, ${-offset.y * 0.4}px, 0)`,
          transition: 'transform 220ms ease-out',
        }}
      />
      {/* Subtle 3D geometric perspective grid */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />
    </div>
  );
}

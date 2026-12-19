import React from 'react';

const COLORS = ['#F97316', '#2563EB', '#F59E0B', '#22C55E', '#EF4444', '#EAB308'];

/**
 * Lightweight pure-CSS confetti burst shown when a workout day finishes.
 */
export function ConfettiBurst({ active }) {
  if (!active) return null;

  const pieces = Array.from({ length: 28 }).map((_, idx) => {
    const left = `${8 + ((idx * 37) % 84)}%`;
    const tx = `${((idx % 2 === 0 ? 1 : -1) * (20 + (idx * 13) % 70))}px`;
    const delay = `${(idx % 6) * 0.06}s`;
    const color = COLORS[idx % COLORS.length];
    return { id: idx, left, tx, delay, color };
  });

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-50 h-64 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece absolute top-0 w-2.5 h-3.5 rounded-sm"
          style={{
            left: p.left,
            backgroundColor: p.color,
            animationDelay: p.delay,
            '--tx': p.tx,
          }}
        />
      ))}
    </div>
  );
}

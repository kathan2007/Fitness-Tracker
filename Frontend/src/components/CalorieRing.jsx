import React from 'react';
import { useCountUp } from '@/hooks/useCountUp';

/**
 * Animated SVG Calorie Ring showing consumed vs target and calories remaining.
 */
export function CalorieRing({ consumed, target, burned = 0 }) {
  const safeTarget = Math.max(1, Number(target) || 2000);
  const netConsumed = Math.max(0, Number(consumed) || 0);
  const remaining = Math.max(0, safeTarget - netConsumed);
  const pct = Math.min(100, Math.round((netConsumed / safeTarget) * 100));

  const animatedRemaining = useCountUp(remaining);
  const animatedConsumed = useCountUp(netConsumed);

  const size = 196;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90 drop-shadow-lg" aria-label="Calorie progress ring">
          <defs>
            <linearGradient id="calorieRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--hero-accent)" />
              <stop offset="55%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>

          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="url(#calorieRingGrad)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Calories Left
          </span>
          <span className="font-heading text-4xl text-white leading-none mt-1">
            {animatedRemaining.toLocaleString()}
          </span>
          <span className="text-xs text-slate-400 mt-1">of {safeTarget.toLocaleString()} kcal</span>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-1 gap-2.5 w-full">
        <div className="recessed-3d p-3 rounded-xl flex sm:items-center justify-between flex-col sm:flex-row">
          <span className="text-xs text-slate-400">Target</span>
          <span className="font-heading text-xl text-white">{safeTarget.toLocaleString()} kcal</span>
        </div>
        <div className="recessed-3d p-3 rounded-xl flex sm:items-center justify-between flex-col sm:flex-row">
          <span className="text-xs text-slate-400">Consumed</span>
          <span className="font-heading text-xl text-brand-orange">{animatedConsumed.toLocaleString()} kcal</span>
        </div>
        <div className="recessed-3d p-3 rounded-xl flex sm:items-center justify-between flex-col sm:flex-row">
          <span className="text-xs text-slate-400">Step Burn</span>
          <span className="font-heading text-xl text-emerald-400">+{burned} kcal</span>
        </div>
      </div>
    </div>
  );
}

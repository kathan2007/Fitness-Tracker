import React from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { useCountUp } from '@/hooks/useCountUp';

/**
 * Interactive 3D Water Glass that fills smoothly with a wave animation.
 */
export function WaterGlass({ waterMl, targetMl, onDrink250, onDrink500, onReset }) {
  const safeTarget = Math.max(500, Number(targetMl) || 2800);
  const pct = Math.min(100, Math.round((waterMl / safeTarget) * 100));
  const animatedWater = useCountUp(waterMl);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      {/* 3D Animated Glass */}
      <div className="relative w-24 h-36 rounded-b-3xl rounded-t-xl recessed-3d border-2 border-blue-400/35 overflow-hidden shrink-0">
        {/* Water fill */}
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-700 ease-out"
          style={{
            height: `${pct}%`,
            background: 'linear-gradient(180deg, rgba(56, 189, 248, 0.85) 0%, rgba(37, 99, 235, 0.95) 100%)',
          }}
        >
          {/* Animated wave crest */}
          {pct > 0 && (
            <svg
              viewBox="0 0 200 20"
              preserveAspectRatio="none"
              className="absolute -top-3 left-0 w-[200%] h-4 animate-water-wave"
            >
              <path
                d="M0 10 Q 25 0, 50 10 T 100 10 T 150 10 T 200 10 L 200 20 L 0 20 Z"
                fill="rgba(125, 211, 252, 0.75)"
              />
            </svg>
          )}
        </div>

        {/* Center percentage label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
          <span className="font-heading text-2xl text-white drop-shadow">{pct}%</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-white/80">
            Hydrated
          </span>
        </div>
      </div>

      {/* Controls & Target Status */}
      <div className="flex-1 w-full space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">Water Today</p>
            <p className="font-heading text-3xl text-blue-400">
              {animatedWater.toLocaleString()} <span className="text-sm text-slate-400">ml</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-slate-400">Daily Target</p>
            <p className="font-heading text-xl text-white">
              {(safeTarget / 1000).toFixed(2)} L
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          {waterMl >= safeTarget
            ? 'Daily hydration goal reached!'
            : `${(safeTarget - waterMl).toLocaleString()} ml remaining for today`}
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onDrink250}
            className="btn-3d-blue text-xs py-2 px-3.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>+250 ml</span>
          </button>
          <button
            type="button"
            onClick={onDrink500}
            className="btn-3d-slate text-xs py-2 px-3.5"
          >
            <Plus className="h-3.5 w-3.5 text-blue-400" />
            <span>+500 ml</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="btn-3d-slate text-xs py-2 px-3 text-slate-300"
            title="Reset today's water count"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Download,
  Droplets,
  Dumbbell,
  Footprints,
  RefreshCw,
  Scale,
  Utensils,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { getWeeklyReport } from '@/services/api';
import { TiltCard } from '@/components/TiltCard';

function GlassChartTooltip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-3d p-3 text-xs space-y-1">
      <p className="font-bold text-white">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-slate-300 flex justify-between gap-3">
          <span>{p.name}:</span>
          <span className="font-heading text-base text-brand-orange">
            {p.value} {unit}
          </span>
        </p>
      ))}
    </div>
  );
}

export default function WeeklyReportPage() {
  const { state, hero, notify } = useApp();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadReport = async () => {
    if (!state.profile) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getWeeklyReport(state.profile, state.dailyLog, state.weeklySplit);
      setReport(data);
    } catch (err) {
      setError(err?.message || 'Unable to load weekly report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [state.profile, state.dailyLog, state.weeklySplit]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="glass-3d h-24 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-3d h-32 animate-pulse" />
          ))}
        </div>
        <div className="glass-3d h-72 animate-pulse" />
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="glass-3d p-10 text-center space-y-4">
        <p className="text-red-400">{error || 'No report data available.'}</p>
        <button type="button" onClick={loadReport} className="btn-3d text-sm">
          <RefreshCw className="h-4 w-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const handleExport = () => {
    const summaryText = [
      'FITNESS TRACKER — 7-DAY WEEKLY PROGRESS REPORT',
      `Athlete: ${state.profile.userId} | Hero Theme: ${hero.name}`,
      `Goal: ${state.profile.weightGoal} | Experience: ${state.profile.experienceLevel}`,
      '------------------------------------------------------',
      `Workouts Completed: ${report.workoutsCompleted} / ${report.workoutsScheduled} sessions`,
      `Diet Adherence: ${report.dietAdherencePct}% (Avg ${report.avgCalories} kcal vs ${report.calorieTarget} kcal target)`,
      `Water Intake Average: ${(report.avgWaterMl / 1000).toFixed(2)} L/day (Target ${(report.waterTargetMl / 1000).toFixed(2)} L)`,
      `Average Daily Steps: ${report.avgSteps.toLocaleString()} steps/day`,
      `Body Weight Change: ${report.weightChangeKg > 0 ? `+${report.weightChangeKg}` : report.weightChangeKg} kg (${report.startWeightKg} kg -> ${report.currentWeightKg} kg)`,
      '',
      hero.reportLine,
    ].join('\n');

    const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fitness-tracker-report-${state.profile.userId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    notify({ type: 'success', title: 'Report Downloaded', message: 'Saved English 7-day report.' });
  };

  const weightValues = report.history.map((d) => d.weightKg);
  const minW = Math.floor(Math.min(...weightValues) - 1);
  const maxW = Math.ceil(Math.max(...weightValues) + 1);

  return (
    <div className="space-y-6">
      <div className="glass-3d p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl recessed-3d">
            <BarChart3 className="h-6 w-6" style={{ color: hero.accent }} />
          </div>
          <div>
            <h1 className="font-heading text-3xl sm:text-4xl text-white">7-Day Weekly Report</h1>
            <p className="text-sm text-slate-300">
              Workouts, diet adherence, hydration, steps, and weight trend for {state.profile.userId}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={loadReport} className="btn-3d-slate text-xs py-2.5 px-3.5">
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <button type="button" onClick={handleExport} className="btn-3d text-xs py-2.5 px-4">
            <Download className="h-3.5 w-3.5" />
            <span>Download Summary</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <TiltCard maxTilt={8} className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Workouts Completed</span>
            <Dumbbell className="h-4 w-4 text-brand-orange" />
          </div>
          <p className="font-heading text-4xl text-white">
            {report.workoutsCompleted} <span className="text-lg text-slate-400">/ {report.workoutsScheduled}</span>
          </p>
          <p className="text-xs text-slate-400">
            {Math.round((report.workoutsCompleted / Math.max(1, report.workoutsScheduled)) * 100)}% weekly completion
          </p>
        </TiltCard>

        <TiltCard maxTilt={8} className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Diet Adherence</span>
            <Utensils className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-heading text-4xl text-emerald-400">{report.dietAdherencePct}%</p>
          <p className="text-xs text-slate-400">
            Avg {report.avgCalories} vs {report.calorieTarget} kcal target
          </p>
        </TiltCard>

        <TiltCard maxTilt={8} className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Water Intake Avg</span>
            <Droplets className="h-4 w-4 text-blue-400" />
          </div>
          <p className="font-heading text-4xl text-blue-400">
            {(report.avgWaterMl / 1000).toFixed(2)} <span className="text-lg text-slate-400">L/day</span>
          </p>
          <p className="text-xs text-slate-400">
            Target: {(report.waterTargetMl / 1000).toFixed(2)} L/day
          </p>
        </TiltCard>

        <TiltCard maxTilt={8} className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Body Weight Change</span>
            <Scale className="h-4 w-4 text-amber-400" />
          </div>
          <p className="font-heading text-4xl text-amber-400">
            {report.weightChangeKg > 0 ? `+${report.weightChangeKg}` : report.weightChangeKg} kg
          </p>
          <p className="text-xs text-slate-400">
            {report.startWeightKg} kg → {report.currentWeightKg} kg
          </p>
        </TiltCard>
      </div>

      {/* 4 Recharts Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Calories vs Target */}
        <div className="glass-3d p-5 space-y-3">
          <h2 className="font-heading text-2xl text-white">Calories Consumed vs Target</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.history} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="day" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} />
                <Tooltip content={<GlassChartTooltip unit="kcal" />} />
                <ReferenceLine y={report.calorieTarget} stroke="#F59E0B" strokeDasharray="4 4" />
                <Bar dataKey="caloriesConsumed" name="Consumed" fill="#F97316" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weight Trend */}
        <div className="glass-3d p-5 space-y-3">
          <h2 className="font-heading text-2xl text-white">7-Day Weight Trend (kg)</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.history} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="wtGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="day" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} domain={[minW, maxW]} />
                <Tooltip content={<GlassChartTooltip unit="kg" />} />
                <Area type="monotone" dataKey="weightKg" name="Weight" stroke="#3B82F6" strokeWidth={3} fill="url(#wtGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Water Intake */}
        <div className="glass-3d p-5 space-y-3">
          <h2 className="font-heading text-2xl text-white">Daily Water Intake (ml)</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.history} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="day" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} />
                <Tooltip content={<GlassChartTooltip unit="ml" />} />
                <ReferenceLine y={report.waterTargetMl} stroke="#22C55E" strokeDasharray="4 4" />
                <Bar dataKey="waterMl" name="Water" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Steps & Workouts */}
        <div className="glass-3d p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-2xl text-white">Daily Steps & Workouts</h2>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Footprints className="h-3.5 w-3.5 text-emerald-400" />
              Avg {report.avgSteps.toLocaleString()} steps/day
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.history} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="day" stroke="#94A3B8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} />
                <Tooltip content={<GlassChartTooltip unit="steps" />} />
                <Bar dataKey="steps" name="Steps" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* English Narrative Summary + Hero Encouragement */}
      <div className="glass-3d p-6 space-y-3" style={{ borderColor: `${hero.accent}66` }}>
        <h2 className="font-heading text-3xl text-white">Weekly English Summary</h2>
        <p className="text-sm text-slate-200 leading-relaxed">
          In the past 7 days, <strong>{state.profile.userId}</strong> completed{' '}
          <strong className="text-brand-orange">
            {report.workoutsCompleted} out of {report.workoutsScheduled}
          </strong>{' '}
          scheduled {state.profile.workoutLocation.toLowerCase()} sessions. Your diet adherence reached{' '}
          <strong className="text-emerald-400">{report.dietAdherencePct}%</strong> with an average intake of{' '}
          <strong>{report.avgCalories} kcal/day</strong> against your{' '}
          <strong>{report.calorieTarget} kcal</strong> goal. Average water intake was{' '}
          <strong className="text-blue-400">{(report.avgWaterMl / 1000).toFixed(2)} L/day</strong>, and body weight changed by{' '}
          <strong className="text-amber-400">
            {report.weightChangeKg > 0 ? `+${report.weightChangeKg}` : report.weightChangeKg} kg
          </strong>{' '}
          toward your <strong>{state.profile.weightGoal}</strong> plan.
        </p>

        <div className="recessed-3d p-4 rounded-xl flex items-center gap-3 mt-2">
          <img src={hero.image} alt={hero.name} className="w-11 h-11 rounded-xl object-cover shrink-0" />
          <p className="text-sm font-semibold italic" style={{ color: hero.accent }}>
            {hero.reportLine}
          </p>
        </div>
      </div>
    </div>
  );
}

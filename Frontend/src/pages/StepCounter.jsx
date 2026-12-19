import React, { useEffect, useRef, useState } from 'react';
import { Activity, Flame, Footprints, Navigation, Play, Plus, ShieldCheck, Square } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { calculateStepStats } from '@/services/calc';
import { TiltCard } from '@/components/TiltCard';
import { useCountUp } from '@/hooks/useCountUp';

const DAILY_STEP_GOAL = 10000;
const MIN_STEP_INTERVAL_MS = 320; // ~300ms minimum interval between steps to ignore hand shaking
const LOW_PASS_ALPHA = 0.22; // Low-pass filter smoothing factor
const STEP_MAGNITUDE_THRESHOLD = 1.45; // m/s^2 dynamic acceleration threshold
const MAX_SHAKE_SPIKE = 16.5; // Reject erratic violent hand-shake spikes

export default function StepCounterPage() {
  const { state, hero, setStepsCount, notify } = useApp();
  const storedSteps = state.dailyLog?.steps || 0;

  const [steps, setLocalSteps] = useState(storedSteps);
  const [motionActive, setMotionActive] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [permissionState, setPermissionState] = useState('prompt');
  const [manualInput, setManualInput] = useState('');
  const [shakeRejectedCount, setShakeRejectedCount] = useState(0);

  // Refs for low-pass peak detection
  const gravityRef = useRef(9.81);
  const smoothedLinearRef = useRef(0);
  const wasAboveRef = useRef(false);
  const lastStepTimeRef = useRef(0);
  const stepsRef = useRef(steps);

  useEffect(() => {
    setLocalSteps(storedSteps);
    stepsRef.current = storedSteps;
  }, [storedSteps]);

  // Persist step changes smoothly
  const commitSteps = (nextVal) => {
    const clean = Math.max(0, Math.round(nextVal));
    stepsRef.current = clean;
    setLocalSteps(clean);
    setStepsCount(clean);
  };

  // DeviceMotion API listener with low-pass filter, magnitude threshold, and 320ms debounce
  useEffect(() => {
    if (!motionActive || typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      return;
    }

    const handleMotion = (event) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;

      const x = acc.x || 0;
      const y = acc.y || 0;
      const z = acc.z || 0;
      const rawMag = Math.sqrt(x * x + y * y + z * z);

      // Low-pass filter estimates baseline gravity
      gravityRef.current = (1 - LOW_PASS_ALPHA) * gravityRef.current + LOW_PASS_ALPHA * rawMag;
      const linearMag = Math.abs(rawMag - gravityRef.current);

      // Secondary low-pass smooths sudden sensor noise
      smoothedLinearRef.current = 0.65 * smoothedLinearRef.current + 0.35 * linearMag;
      const smoothed = smoothedLinearRef.current;

      const now = performance.now();

      // Reject violent hand shaking spikes
      if (smoothed > MAX_SHAKE_SPIKE) {
        setShakeRejectedCount((c) => c + 1);
        wasAboveRef.current = false;
        return;
      }

      if (smoothed >= STEP_MAGNITUDE_THRESHOLD && !wasAboveRef.current) {
        wasAboveRef.current = true;
        if (now - lastStepTimeRef.current >= MIN_STEP_INTERVAL_MS) {
          lastStepTimeRef.current = now;
          commitSteps(stepsRef.current + 1);
        } else {
          // Rapid oscillation under ~300 ms treated as shake noise
          setShakeRejectedCount((c) => c + 1);
        }
      } else if (smoothed < STEP_MAGNITUDE_THRESHOLD * 0.6) {
        wasAboveRef.current = false;
      }
    };

    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  }, [motionActive]);

  // Desktop fallback walking simulation
  useEffect(() => {
    if (!simulating) return;
    const id = setInterval(() => {
      commitSteps(stepsRef.current + 2);
    }, 900);
    return () => clearInterval(id);
  }, [simulating]);

  const handleEnableMotion = async () => {
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      setPermissionState('unsupported');
      notify({
        type: 'warning',
        title: 'Motion Sensor Unavailable',
        message: 'Using desktop fallback — start simulation or add steps manually.',
      });
      return;
    }

    try {
      // iOS 13+ requires explicit permission prompt inside user gesture
      if (typeof DeviceMotionEvent.requestPermission === 'function') {
        const res = await DeviceMotionEvent.requestPermission();
        setPermissionState(res);
        if (res !== 'granted') {
          notify({
            type: 'warning',
            title: 'Motion Permission Denied',
            message: 'Switched to manual & simulation controls.',
          });
          return;
        }
      } else {
        setPermissionState('granted');
      }
      setMotionActive(true);
      notify({
        type: 'success',
        title: 'Pedometer Active',
        message: 'Low-pass peak detection enabled (~320 ms anti-shake filter).',
      });
    } catch {
      setPermissionState('denied');
      notify({
        type: 'warning',
        title: 'Could Not Start Sensor',
        message: 'Use manual or simulated step tracking below.',
      });
    }
  };

  const stats = calculateStepStats(steps);
  const animatedSteps = useCountUp(stats.steps);
  const goalPct = Math.min(100, Math.round((stats.steps / DAILY_STEP_GOAL) * 100));

  return (
    <div className="space-y-6">
      <div className="glass-3d p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl recessed-3d">
            <Footprints className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <h1 className="font-heading text-3xl sm:text-4xl text-white">Smart Step Counter</h1>
            <p className="text-sm text-slate-300">
              DeviceMotion pedometer with low-pass filter, magnitude threshold, and 320 ms anti-shake debounce.
            </p>
          </div>
        </div>

        <span className="recessed-3d px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>Sensor: {motionActive ? 'Listening' : permissionState}</span>
        </span>
      </div>

      {/* 3 Core Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <TiltCard maxTilt={9} className="p-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Steps Today</span>
            <Footprints className="h-4 w-4 text-blue-400" />
          </div>
          <p className="font-heading text-5xl text-white">{animatedSteps.toLocaleString()}</p>
          <p className="text-xs text-slate-400">Daily goal: {DAILY_STEP_GOAL.toLocaleString()} steps</p>
        </TiltCard>

        <TiltCard maxTilt={9} className="p-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Distance Covered</span>
            <Navigation className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-heading text-5xl text-emerald-400">
            {stats.distanceKm} <span className="text-xl text-slate-400">km</span>
          </p>
          <p className="text-xs text-slate-400">Estimated stride: 0.76 m/step</p>
        </TiltCard>

        <TiltCard maxTilt={9} className="p-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-400">
            <span>Calories Burned</span>
            <Flame className="h-4 w-4 text-brand-orange" />
          </div>
          <p className="font-heading text-5xl text-brand-orange">
            {stats.caloriesBurned} <span className="text-xl text-slate-400">kcal</span>
          </p>
          <p className="text-xs text-slate-400">Syncs directly with Dashboard</p>
        </TiltCard>
      </div>

      {/* Progress & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TiltCard maxTilt={5} className="p-6 space-y-5">
          <h2 className="font-heading text-2xl text-white">Mobile Sensor & Desktop Fallback</h2>

          <div className="recessed-3d p-4 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-300">Daily Goal Progress</span>
              <span style={{ color: hero.accent }}>{goalPct}%</span>
            </div>
            <div className="h-3 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${goalPct}%`,
                  background: `linear-gradient(90deg, #2563EB, ${hero.accent})`,
                }}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Anti-shake impulses filtered out: <strong className="text-white">{shakeRejectedCount}</strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {!motionActive ? (
              <button type="button" onClick={handleEnableMotion} className="btn-3d-blue text-sm">
                <Activity className="h-4 w-4" />
                <span>Enable DeviceMotion Pedometer</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMotionActive(false)}
                className="btn-3d-slate text-sm border-red-400/50 text-red-300"
              >
                <Square className="h-4 w-4" />
                <span>Stop Motion Sensor</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSimulating((s) => !s)}
              className="btn-3d text-sm"
            >
              {simulating ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span>{simulating ? 'Stop Walk Simulation' : 'Simulate Walking (Desktop)'}</span>
            </button>
          </div>
        </TiltCard>

        {/* Manual Entry */}
        <TiltCard maxTilt={5} className="p-6 space-y-5">
          <h2 className="font-heading text-2xl text-white">Manual Step Entry</h2>
          <p className="text-xs text-slate-400">
            Add steps from a treadmill or external smartwatch, or use quick increments below.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = Number(manualInput);
              if (val > 0) {
                commitSteps(steps + val);
                setManualInput('');
                notify({ type: 'success', title: 'Steps Added', message: `+${val} steps logged.` });
              }
            }}
            className="flex gap-3"
          >
            <input
              type="number"
              min={1}
              max={100000}
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Enter steps to add (e.g. 1500)"
              className="input-3d"
            />
            <button type="submit" className="btn-3d text-sm shrink-0">
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </form>

          <div className="flex flex-wrap gap-2.5">
            {[250, 500, 1000, 2500].map((inc) => (
              <button
                key={inc}
                type="button"
                onClick={() => commitSteps(steps + inc)}
                className="btn-3d-slate text-xs py-2 px-3.5"
              >
                +{inc.toLocaleString()} steps
              </button>
            ))}
          </div>
        </TiltCard>
      </div>
    </div>
  );
}

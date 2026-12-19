import React from 'react';
import {
  Bell,
  BellRing,
  Droplets,
  Play,
  ShieldAlert,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useWaterReminder } from '@/context/WaterReminderContext';
import { TiltCard } from '@/components/TiltCard';
import { WaterGlass } from '@/components/WaterGlass';

function formatCountdown(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function WaterReminderPage() {
  const { state, drinkWater, setWaterAbsolute, notify } = useApp();
  const {
    intervalValue,
    intervalUnit,
    isRunning,
    isMuted,
    permission,
    secondsRemaining,
    lastTriggeredAt,
    setIntervalValue,
    setIntervalUnit,
    requestNotificationPermission,
    startReminder,
    stopReminder,
    toggleMute,
    testAlarmNow,
  } = useWaterReminder();

  const targetMl = state.targets?.waterTargetMl || 2800;
  const waterMl = state.dailyLog?.waterMl || 0;

  return (
    <div className="space-y-6">
      <div className="glass-3d p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl recessed-3d">
            <BellRing className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <h1 className="font-heading text-3xl sm:text-4xl text-white">Water Reminder & Alarm</h1>
            <p className="text-sm text-slate-300">
              Schedule browser notifications and Web Audio alarms at any minute or hour interval.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleMute}
            className="btn-3d-slate text-xs py-2.5 px-3.5"
            aria-pressed={isMuted}
          >
            {isMuted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
            <span>{isMuted ? 'Alarm Muted' : 'Sound On'}</span>
          </button>

          <div className="recessed-3d px-3.5 py-2 rounded-xl flex items-center gap-2 text-xs font-semibold">
            {permission === 'granted' ? (
              <>
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span className="text-emerald-300">Notifications Granted</span>
              </>
            ) : permission === 'denied' ? (
              <>
                <ShieldAlert className="h-4 w-4 text-amber-400" />
                <span className="text-amber-300">Permission Denied (Audio & In-App Active)</span>
              </>
            ) : (
              <>
                <Bell className="h-4 w-4 text-blue-400" />
                <span className="text-slate-200">Status: {permission}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {permission === 'denied' && (
        <div className="glass-3d p-4 border-amber-400/40 text-xs text-amber-200">
          Browser notifications are currently blocked in your site settings. Your countdown timer, audible Web Audio beep (unless muted), and in-app hydration alerts will continue working normally.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Interval Config */}
        <TiltCard maxTilt={5} className="p-6 space-y-5">
          <h2 className="font-heading text-2xl text-white">Interval Controls</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="wr-val" className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                Interval
              </label>
              <input
                id="wr-val"
                type="number"
                min={1}
                max={24}
                disabled={isRunning}
                value={intervalValue}
                onChange={(e) => setIntervalValue(Math.max(1, Number(e.target.value) || 1))}
                className="input-3d font-heading text-2xl disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="wr-unit" className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                Unit
              </label>
              <select
                id="wr-unit"
                disabled={isRunning}
                value={intervalUnit}
                onChange={(e) => setIntervalUnit(e.target.value)}
                className="input-3d bg-[#090E1A] font-semibold disabled:opacity-60"
              >
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase text-slate-400">Presets</p>
            <div className="flex flex-wrap gap-2">
              {[
                { label: '1 min (Test)', val: 1, unit: 'minutes' },
                { label: '15 min', val: 15, unit: 'minutes' },
                { label: '30 min', val: 30, unit: 'minutes' },
                { label: '1 hour', val: 1, unit: 'hours' },
                { label: '2 hours', val: 2, unit: 'hours' },
              ].map((p) => {
                const active = intervalValue === p.val && intervalUnit === p.unit;
                return (
                  <button
                    key={p.label}
                    type="button"
                    disabled={isRunning}
                    onClick={() => {
                      setIntervalValue(p.val);
                      setIntervalUnit(p.unit);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all disabled:opacity-50 ${
                      active
                        ? 'bg-blue-600/25 border-blue-400 text-blue-300'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/30'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            {!isRunning ? (
              <button type="button" onClick={startReminder} className="btn-3d-blue flex-1 text-sm">
                <Play className="h-4 w-4" />
                <span>Start Reminder</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopReminder}
                className="flex-1 px-5 py-3 rounded-xl font-semibold text-white bg-red-600 hover:bg-red-500 border border-red-400/50 border-b-4 border-b-red-900 inline-flex items-center justify-center gap-2 transition-all text-sm"
              >
                <Square className="h-4 w-4" />
                <span>Stop Reminder</span>
              </button>
            )}

            <button type="button" onClick={testAlarmNow} className="btn-3d-slate text-sm">
              <Bell className="h-4 w-4 text-brand-orange" />
              <span>Test Alarm</span>
            </button>
          </div>

          {permission === 'default' && (
            <button
              type="button"
              onClick={requestNotificationPermission}
              className="w-full py-2.5 rounded-xl text-xs font-semibold border border-blue-400/40 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20"
            >
              Request Browser Notification Permission
            </button>
          )}
        </TiltCard>

        {/* Live Countdown + Animated Water Glass */}
        <TiltCard maxTilt={5} className="p-6 space-y-6">
          <div className="recessed-3d p-5 rounded-2xl text-center space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
              {isRunning ? 'Countdown to Next Reminder' : 'Timer Idle'}
            </p>
            <p className={`font-heading text-5xl ${isRunning ? 'text-blue-400' : 'text-slate-600'}`}>
              {isRunning ? formatCountdown(secondsRemaining) : '00:00:00'}
            </p>
            <p className="text-xs text-slate-400">
              {isRunning
                ? `Firing every ${intervalValue} ${intervalUnit} (${isMuted ? 'Muted' : 'Audible beep on'})`
                : 'Choose an interval and tap Start Reminder.'}
            </p>
            {lastTriggeredAt && (
              <p className="text-xs text-emerald-400 font-semibold pt-1">
                Last triggered at {lastTriggeredAt}
              </p>
            )}
          </div>

          <WaterGlass
            waterMl={waterMl}
            targetMl={targetMl}
            onDrink250={async () => {
              await drinkWater(250);
              notify({ type: 'info', title: '+250 ml Logged', message: 'Stay hydrated!' });
            }}
            onDrink500={async () => {
              await drinkWater(500);
              notify({ type: 'info', title: '+500 ml Logged', message: 'Great hydration boost!' });
            }}
            onReset={() => setWaterAbsolute(0)}
          />
        </TiltCard>
      </div>
    </div>
  );
}

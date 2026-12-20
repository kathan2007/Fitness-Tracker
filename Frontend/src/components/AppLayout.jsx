import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Dumbbell,
  Camera,
  Footprints,
  Droplets,
  BarChart3,
  UserCog,
  LogOut,
  BellRing,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useWaterReminder } from '@/context/WaterReminderContext';
import { ParallaxBackground } from './ParallaxBackground';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { to: '/workout', label: 'Workout', short: 'Workout', icon: Dumbbell },
  { to: '/food-scan', label: 'Food Scan (AI)', short: 'Scan', icon: Camera },
  { to: '/steps', label: 'Step Counter', short: 'Steps', icon: Footprints },
  { to: '/water-reminder', label: 'Water Reminder', short: 'Water', icon: Droplets },
  { to: '/weekly-report', label: 'Weekly Report', short: 'Report', icon: BarChart3 },
  { to: '/account', label: 'Account', short: 'Account', icon: UserCog },
];

function formatTimer(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function AppLayout() {
  const { state, hero, logoutUser } = useApp();
  const { isRunning, secondsRemaining } = useWaterReminder();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <ParallaxBackground />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-72 shrink-0 p-5 border-r border-white/10 bg-[#0B1222]/85 backdrop-blur-xl sticky top-0 h-screen z-20">
        {/* Brand */}
        <div className="flex items-center gap-3 mb-6">
          <div
            className="w-11 h-11 rounded-xl glass-3d flex items-center justify-center overflow-hidden"
            style={{ borderColor: hero.accent, boxShadow: `0 8px 20px -6px ${hero.glow}` }}
          >
            <img src="/logo.png" alt="Fitness Tracker" className="w-full h-full object-cover" />
          </div>
          <div>
            <span className="font-heading text-2xl tracking-wider text-white block leading-none">
              FITNESS TRACKER
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: hero.accent }}>
              {hero.name} Theme
            </span>
          </div>
        </div>

        {/* Hero Avatar Header Card */}
        {state.profile && (
          <div
            className="glass-3d p-3.5 mb-5 flex items-center gap-3"
            style={{ borderColor: `${hero.accent}55` }}
          >
            <img
              src={hero.image}
              alt={hero.name}
              className="w-12 h-12 rounded-xl object-cover border border-white/20 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white truncate">{state.profile.userId}</p>
              <p className="text-xs font-semibold truncate" style={{ color: hero.accent }}>
                {state.profile.weightGoal}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {state.profile.workoutLocation} • {state.profile.experienceLevel}
              </p>
            </div>
          </div>
        )}

        {/* Active Water Reminder Pill */}
        {isRunning && (
          <NavLink
            to="/water-reminder"
            className="mb-4 px-3.5 py-2.5 rounded-xl bg-blue-600/20 border border-blue-400/40 flex items-center justify-between text-xs font-semibold text-blue-300"
          >
            <span className="flex items-center gap-1.5">
              <BellRing className="h-3.5 w-3.5 animate-pulse" />
              Next Water Alarm
            </span>
            <span className="font-heading text-base">{formatTimer(secondsRemaining)}</span>
          </NavLink>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto no-scrollbar" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'glass-3d text-white'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`
              }
              style={({ isActive }) =>
                isActive ? { borderColor: hero.accent, boxShadow: `0 10px 24px -10px ${hero.glow}` } : undefined
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="h-4 w-4 shrink-0" style={{ color: isActive ? hero.accent : undefined }} />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-4 flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-20 px-4 py-3 border-b border-white/10 bg-[#0F172A]/90 backdrop-blur-xl flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src={hero.image}
            alt={hero.name}
            className="w-9 h-9 rounded-xl object-cover border"
            style={{ borderColor: hero.accent }}
          />
          <div>
            <span className="font-heading text-xl text-white leading-none block">FITNESS TRACKER</span>
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: hero.accent }}>
              {state.profile?.userId} • {hero.name}
            </span>
          </div>
        </div>

        {isRunning && (
          <NavLink
            to="/water-reminder"
            className="px-2.5 py-1 rounded-full bg-blue-600/20 border border-blue-400/40 text-xs font-heading text-blue-300 flex items-center gap-1"
          >
            <BellRing className="h-3 w-3" />
            {formatTimer(secondsRemaining)}
          </NavLink>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-[#0F172A]/95 backdrop-blur-xl px-1 py-1.5"
        aria-label="Mobile bottom navigation"
      >
        <div className="grid grid-cols-7 gap-0.5">
          {NAV_ITEMS.map(({ to, short, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl text-[10px] font-semibold transition-all ${
                  isActive ? 'text-white bg-white/10' : 'text-slate-400 hover:text-white'
                }`
              }
              style={({ isActive }) => (isActive ? { color: hero.accent } : undefined)}
            >
              <Icon className="h-4 w-4 mb-0.5" />
              <span className="truncate max-w-full">{short}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

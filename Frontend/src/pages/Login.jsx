import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Dumbbell, ArrowRight, UserCheck, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { warmupBackend } from '@/services/api';
import { ParallaxBackground } from '@/components/ParallaxBackground';
import { TiltCard } from '@/components/TiltCard';

export default function LoginPage() {
  const navigate = useNavigate();
  const { loginUser, notify } = useApp();

  const [userId, setUserId] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    warmupBackend();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = userId.trim();

    if (!cleaned) {
      setError('Please enter your User ID to begin.');
      return;
    }
    if (cleaned.length < 3 || cleaned.length > 32) {
      setError('User ID must be between 3 and 32 characters.');
      return;
    }
    if (!/^[a-zA-Z0-9_.-]+$/.test(cleaned)) {
      setError('User ID can only contain letters, numbers, dots, hyphens, or underscores.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const { profile } = await loginUser(cleaned);
      if (profile.onboardingComplete) {
        notify({
          type: 'success',
          title: `Welcome back, ${profile.userId}`,
          message: 'Your personalized fitness dashboard is ready.',
        });
        navigate('/dashboard', { replace: true });
      } else {
        notify({
          type: 'info',
          title: 'Account Created',
          message: 'Complete Steps 2 through 8 to generate your custom fitness plan.',
        });
        navigate('/onboarding', { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 relative">
      <ParallaxBackground />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-md"
      >
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 rounded-2xl glass-3d flex items-center justify-center mb-4 border-brand-orange/50 overflow-hidden">
            <img src="/logo.png" alt="Fitness Tracker" className="w-full h-full object-cover" />
          </div>
          <h1 className="font-heading text-4xl sm:text-5xl tracking-wider text-white">
            FITNESS TRACKER
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            AI-Powered Training & Precision Nutrition PWA
          </p>
        </div>

        <TiltCard maxTilt={7} popZ={8} className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-brand-orange/15 text-brand-orange border border-brand-orange/35">
              Step 1 of 8
            </span>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
              User ID Login
            </span>
          </div>

          <div>
            <h2 className="font-heading text-3xl text-white">Sign In To Begin</h2>
            <p className="text-sm text-slate-300 mt-1">
              Enter a User ID to start or resume your fitness plan. You can update your User ID later in Account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="space-y-2">
              <label htmlFor="login-user-id" className="block text-sm font-semibold text-slate-200">
                User ID
              </label>
              <div className="relative">
                <UserCheck className="h-5 w-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-user-id"
                  type="text"
                  value={userId}
                  onChange={(e) => {
                    setUserId(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="e.g. hero_alex99"
                  className="input-3d pl-11"
                  autoComplete="username"
                  autoFocus
                />
              </div>
              {error && (
                <p role="alert" className="text-xs text-red-400 font-medium">
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-3d w-full text-base"
            >
              <span>{loading ? 'Signing In...' : 'Continue to Body Metrics'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Try quick demo?
            </span>
            <button
              type="button"
              onClick={() => {
                setUserId(`hero_${Math.floor(100 + Math.random() * 900)}`);
                setError(null);
              }}
              className="text-xs font-semibold text-blue-400 hover:underline"
            >
              Fill Random User ID
            </button>
          </div>
        </TiltCard>
      </motion.div>
    </div>
  );
}

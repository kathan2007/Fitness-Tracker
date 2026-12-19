import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, LogOut, Save, Sparkles, UserCog } from 'lucide-react';
import { HERO_THEMES } from '@/assets';
import { useApp } from '@/context/AppContext';
import { calculateNutritionTargets, getWorkoutPrescription } from '@/services/calc';
import { TiltCard } from '@/components/TiltCard';

export default function AccountPage() {
  const navigate = useNavigate();
  const { state, hero, saveAccountSettings, logoutUser, notify } = useApp();

  const [form, setForm] = useState(() => (state.profile ? { ...state.profile } : null));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  if (!state.profile || !form) return null;

  const previewTargets = calculateNutritionTargets(form);
  const previewPrescription = getWorkoutPrescription(form.weightGoal, form.experienceLevel);

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanId = String(form.userId || '').trim();
    if (cleanId.length < 3) {
      setError('User ID must be at least 3 characters.');
      return;
    }
    if (!form.age || form.age < 13 || form.age > 100) {
      setError('Age must be between 13 and 100.');
      return;
    }
    if (!form.weightKg || form.weightKg < 30 || form.weightKg > 250) {
      setError('Weight must be between 30 and 250 kg.');
      return;
    }
    if (!form.heightCm || form.heightCm < 110 || form.heightCm > 240) {
      setError('Height must be between 110 and 240 cm.');
      return;
    }
    if (!form.targetWeightKg || form.targetWeightKg < 30 || form.targetWeightKg > 250) {
      setError('Target weight must be between 30 and 250 kg.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await saveAccountSettings(state.profile.userId, { ...form, userId: cleanId });
      notify({
        type: 'success',
        title: 'Account & Plan Recalculated',
        message: `${previewTargets.calorieTarget} kcal/day, ${(previewTargets.waterTargetMl / 1000).toFixed(2)} L water, ${form.dietPreference} meals active.`,
      });
    } catch (err) {
      setError(err?.message || 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logoutUser();
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-6">
      <div className="glass-3d p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl recessed-3d">
            <UserCog className="h-6 w-6" style={{ color: hero.accent }} />
          </div>
          <div>
            <h1 className="font-heading text-3xl sm:text-4xl text-white">Account & Plan Settings</h1>
            <p className="text-sm text-slate-300">
              Update your User ID or profile metrics anytime. Saving immediately recalculates your Dashboard and Workout split.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="btn-3d-slate text-xs py-2.5 px-4 text-red-300 border-red-400/35"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>

      {/* Live Preview */}
      <TiltCard maxTilt={4} className="p-5 space-y-3" style={{ borderColor: `${hero.accent}55` }}>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: hero.accent }}>
          <Sparkles className="h-4 w-4" />
          <span>Live Recalculation Preview</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="recessed-3d p-3 rounded-xl">
            <p className="text-[11px] text-slate-400">Daily Calories</p>
            <p className="font-heading text-2xl text-brand-orange">{previewTargets.calorieTarget} kcal</p>
          </div>
          <div className="recessed-3d p-3 rounded-xl">
            <p className="text-[11px] text-slate-400">Macros (P / C / F / Fiber)</p>
            <p className="font-heading text-lg text-white mt-0.5">
              {previewTargets.proteinG}g / {previewTargets.carbsG}g / {previewTargets.fatG}g / {previewTargets.fiberG}g
            </p>
          </div>
          <div className="recessed-3d p-3 rounded-xl">
            <p className="text-[11px] text-slate-400">Water Target</p>
            <p className="font-heading text-2xl text-blue-400">
              {(previewTargets.waterTargetMl / 1000).toFixed(2)} L
            </p>
          </div>
          <div className="recessed-3d p-3 rounded-xl">
            <p className="text-[11px] text-slate-400">Workout Volume</p>
            <p className="font-heading text-lg text-white mt-0.5">
              {previewPrescription.primarySets} sets × {previewPrescription.reps} reps
            </p>
          </div>
        </div>
      </TiltCard>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="glass-3d p-6 space-y-5">
          <h2 className="font-heading text-2xl text-white">Identity & Body Metrics</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="acc-uid" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                User ID
              </label>
              <input
                id="acc-uid"
                type="text"
                value={form.userId}
                onChange={(e) => setForm({ ...form, userId: e.target.value })}
                className="input-3d"
              />
            </div>

            <div>
              <label htmlFor="acc-age" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Age
              </label>
              <input
                id="acc-age"
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                className="input-3d"
              />
            </div>

            <div>
              <label htmlFor="acc-gender" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Gender
              </label>
              <select
                id="acc-gender"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="input-3d bg-[#090E1A]"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="acc-weight" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Weight (kg)
              </label>
              <input
                id="acc-weight"
                type="number"
                step={0.5}
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })}
                className="input-3d"
              />
            </div>

            <div>
              <label htmlFor="acc-height" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Height (cm)
              </label>
              <input
                id="acc-height"
                type="number"
                value={form.heightCm}
                onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })}
                className="input-3d"
              />
            </div>

            <div>
              <label htmlFor="acc-target-weight" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Target Weight (kg)
              </label>
              <input
                id="acc-target-weight"
                type="number"
                step={0.5}
                value={form.targetWeightKg}
                onChange={(e) => setForm({ ...form, targetWeightKg: Number(e.target.value) })}
                className="input-3d"
              />
            </div>
          </div>

          <h2 className="font-heading text-2xl text-white pt-2">Training & Diet Preferences</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="acc-loc" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Workout Location
              </label>
              <select
                id="acc-loc"
                value={form.workoutLocation}
                onChange={(e) => setForm({ ...form, workoutLocation: e.target.value })}
                className="input-3d bg-[#090E1A]"
              >
                <option value="Gym">Gym</option>
                <option value="Home">Home</option>
              </select>
            </div>

            <div>
              <label htmlFor="acc-diet" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Diet Preference
              </label>
              <select
                id="acc-diet"
                value={form.dietPreference}
                onChange={(e) => setForm({ ...form, dietPreference: e.target.value })}
                className="input-3d bg-[#090E1A]"
              >
                <option value="Vegetarian">Vegetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
                <option value="Eggitarian">Eggitarian</option>
                <option value="Both">Both</option>
              </select>
            </div>

            <div>
              <label htmlFor="acc-goal" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Weight Goal
              </label>
              <select
                id="acc-goal"
                value={form.weightGoal}
                onChange={(e) => setForm({ ...form, weightGoal: e.target.value })}
                className="input-3d bg-[#090E1A]"
              >
                <option value="Weight Loss">Weight Loss</option>
                <option value="Maintain Weight">Maintain Weight</option>
                <option value="Weight Gain">Weight Gain</option>
              </select>
            </div>

            <div>
              <label htmlFor="acc-freq" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Training Frequency
              </label>
              <select
                id="acc-freq"
                value={form.trainingFrequency}
                onChange={(e) => setForm({ ...form, trainingFrequency: e.target.value })}
                className="input-3d bg-[#090E1A]"
              >
                <option value="2-3 days">2-3 days</option>
                <option value="4-5 days">4-5 days</option>
                <option value="6 days">6 days</option>
              </select>
            </div>

            <div>
              <label htmlFor="acc-exp" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                Experience Level
              </label>
              <select
                id="acc-exp"
                value={form.experienceLevel}
                onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })}
                className="input-3d bg-[#090E1A]"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>
        </div>

        {/* Hero Theme Selector */}
        <div className="glass-3d p-6 space-y-4">
          <h2 className="font-heading text-2xl text-white">Motivation Hero & Theme</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {HERO_THEMES.map((item) => {
              const selected = form.heroId === item.id;
              return (
                <TiltCard
                  key={item.id}
                  maxTilt={10}
                  onClick={() => setForm({ ...form, heroId: item.id })}
                  className="p-2.5 cursor-pointer text-center"
                  style={{
                    borderColor: selected ? item.accent : undefined,
                    boxShadow: selected ? `0 0 22px ${item.glow}` : undefined,
                  }}
                >
                  {selected && (
                    <span
                      className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-slate-950"
                      style={{ backgroundColor: item.accent }}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full aspect-square rounded-xl object-cover mb-2"
                  />
                  <p className="font-heading text-lg text-white">{item.name}</p>
                </TiltCard>
              );
            })}
          </div>
        </div>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-500/15 border border-red-400/40 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-3d text-base">
            <Save className="h-4 w-4" />
            <span>{saving ? 'Recalculating...' : 'Save & Recalculate Plans'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

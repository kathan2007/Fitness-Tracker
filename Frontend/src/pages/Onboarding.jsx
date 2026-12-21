import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  Check,
  Dumbbell,
  Flame,
  Home,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { HERO_THEMES } from '@/assets';
import { useApp } from '@/context/AppContext';
import { ParallaxBackground } from '@/components/ParallaxBackground';
import { TiltCard } from '@/components/TiltCard';

const STEP_META = [
  { step: 2, label: 'Body Metrics', title: 'Enter Your Body Metrics', subtitle: 'Your age, gender, weight, height, and target weight drive accurate BMR, calorie, and hydration calculations.' },
  { step: 3, label: 'Motivation Avatar', title: 'Choose Your Motivation Hero', subtitle: 'Your chosen character sets your app accent theme, header avatar, and daily motivation.' },
  { step: 4, label: 'Workout Location', title: 'Home or Gym Workout?', subtitle: 'Home uses bodyweight and dumbbells; Gym uses barbells, cables, and machines.' },
  { step: 5, label: 'Diet Preference', title: 'Select Diet Preference', subtitle: 'Your dashboard meal plan is strictly filtered to match your diet preference.' },
  { step: 6, label: 'Weight Goal', title: 'Select Your Weight Goal', subtitle: 'Calorie targets, protein intake, rep ranges, and rest periods adapt to this goal.' },
  { step: 7, label: 'Training Frequency', title: 'Weekly Training Frequency', subtitle: 'Determines your activity factor and weekly muscle split with explicit rest days.' },
  { step: 8, label: 'Experience Level', title: 'Experience Level', subtitle: 'Tunes working sets, rep ranges, and training volume for your readiness.' },
];

const slideVariants = {
  enter: (dir) => ({ x: dir > 0 ? 40 : -40, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir > 0 ? -40 : 40, opacity: 0 }),
};

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { state, hero, updateDraft, setOnboardingStep, finishOnboarding, logoutUser, notify } = useApp();

  const [direction, setDirection] = useState(1);
  const [error, setError] = useState(null);
  const [buildingPlan, setBuildingPlan] = useState(false);

  const profile = state.profile;
  const currentStep = state.onboardingStep;
  if (!profile) return null;

  const meta = STEP_META.find((m) => m.step === currentStep) || STEP_META[0];

  const validateStep = () => {
    if (currentStep === 2) {
      const age = Number(profile.age);
      const weight = Number(profile.weightKg);
      const height = Number(profile.heightCm);
      const targetWeight = Number(profile.targetWeightKg);

      if (!age || age < 13 || age > 100) return 'Age must be between 13 and 100 years.';
      if (!['male', 'female', 'other'].includes(profile.gender)) return 'Please select a gender.';
      if (!weight || weight < 30 || weight > 250) return 'Body weight must be between 30 and 250 kg.';
      if (!height || height < 110 || height > 240) return 'Height must be between 110 and 240 cm.';
      if (!targetWeight || targetWeight < 30 || targetWeight > 250) {
        return 'Target weight must be between 30 and 250 kg.';
      }
    }
    if (currentStep === 3 && !profile.heroId) return 'Please choose a hero avatar.';
    if (currentStep === 4 && !profile.workoutLocation) return 'Please select Home or Gym.';
    if (currentStep === 5 && !profile.dietPreference) return 'Please select a diet preference.';
    if (currentStep === 6 && !profile.weightGoal) return 'Please select a weight goal.';
    if (currentStep === 7 && !profile.trainingFrequency) return 'Please select your training frequency.';
    if (currentStep === 8 && !profile.experienceLevel) return 'Please select your experience level.';
    return null;
  };

  const handleNext = async () => {
    const err = validateStep();
    if (err) {
      setError(err);
      return;
    }
    setError(null);

    if (currentStep < 8) {
      setDirection(1);
      setOnboardingStep(currentStep + 1);
      return;
    }

    // Step 8 finished -> Show animated "Building your plan..." screen then redirect
    setBuildingPlan(true);
    try {
      await Promise.all([
        finishOnboarding(profile),
        new Promise((r) => setTimeout(r, 1500)),
      ]);
      notify({
        type: 'success',
        title: 'Plan Built Successfully',
        message: `${hero.name} theme activated! Targets and weekly split are ready.`,
      });
      navigate('/dashboard', { replace: true });
    } catch (e) {
      setBuildingPlan(false);
      setError(e?.message || 'Could not save your profile. Please try again.');
    }
  };

  const handleBack = () => {
    setError(null);
    if (currentStep > 2) {
      setDirection(-1);
      setOnboardingStep(currentStep - 1);
    } else {
      logoutUser();
      navigate('/login', { replace: true });
    }
  };

  if (buildingPlan) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <ParallaxBackground />
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-3d p-8 sm:p-10 max-w-md w-full text-center space-y-6"
          style={{ borderColor: hero.accent }}
        >
          <div className="relative w-24 h-24 mx-auto">
            <div
              className="absolute inset-0 rounded-full border-4 border-t-transparent animate-spin"
              style={{ borderColor: `${hero.accent} transparent ${hero.accent} ${hero.accent}` }}
            />
            <img
              src={hero.image}
              alt={hero.name}
              className="w-20 h-20 rounded-full object-cover absolute top-2 left-2 border border-white/20"
            />
          </div>

          <div>
            <h1 className="font-heading text-4xl text-white tracking-wider">Building Your Plan...</h1>
            <p className="text-sm text-slate-300 mt-2">
              Calculating BMR, TDEE, {profile.dietPreference} nutrition, and your {profile.trainingFrequency}{' '}
              {profile.workoutLocation} split.
            </p>
          </div>

          <div className="space-y-2 text-left text-xs text-slate-300 recessed-3d p-4 rounded-xl">
            <p className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" />
              Mifflin-St Jeor calorie & macro targets computed
            </p>
            <p className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" />
              {profile.dietPreference} diet filter locked in
            </p>
            <p className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-400" />
              {profile.weightGoal} ({profile.experienceLevel}) split & reps generated
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-6 px-4 sm:px-6 flex flex-col items-center">
      <ParallaxBackground />

      {/* Top Brand + User ID */}
      <div className="w-full max-w-4xl flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl glass-3d flex items-center justify-center border-brand-orange/40">
            <Dumbbell className="h-5 w-5 text-brand-orange" />
          </div>
          <span className="font-heading text-2xl tracking-wider text-white">FITNESS TRACKER</span>
        </div>

        <span className="recessed-3d px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-300">
          User ID: <strong style={{ color: hero.accent }}>{profile.userId}</strong>
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full max-w-4xl glass-3d p-4 mb-6">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          <span className="uppercase tracking-wider" style={{ color: hero.accent }}>
            Step {currentStep} of 8 — {meta.label}
          </span>
          <span className="text-slate-400">{Math.round((currentStep / 8) * 100)}%</span>
        </div>
        <div className="grid grid-cols-8 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => {
            const done = s < currentStep;
            const active = s === currentStep;
            return (
              <div
                key={s}
                className="h-2.5 rounded-full transition-all duration-300"
                style={{
                  background: done
                    ? '#22C55E'
                    : active
                    ? `linear-gradient(90deg, ${hero.accent}, #F97316)`
                    : 'rgba(255,255,255,0.1)',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Main Step Card */}
      <div className="w-full max-w-4xl glass-3d p-6 sm:p-8" style={{ transformStyle: 'flat' }}>
        <div className="mb-6">
          <h1 className="font-heading text-3xl sm:text-4xl text-white">{meta.title}</h1>
          <p className="text-sm text-slate-300 mt-1">{meta.subtitle}</p>
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentStep}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.24, ease: 'easeOut' }}
          >
            {/* STEP 2: BODY METRICS */}
            {currentStep === 2 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="ob-age" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Age (years)
                  </label>
                  <input
                    id="ob-age"
                    type="number"
                    min={13}
                    max={100}
                    value={profile.age ?? ''}
                    onChange={(e) => updateDraft({ age: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="input-3d font-heading text-2xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ob-gender" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Gender
                  </label>
                  <select
                    id="ob-gender"
                    value={profile.gender || 'male'}
                    onChange={(e) => updateDraft({ gender: e.target.value })}
                    className="input-3d bg-[#090E1A] font-semibold"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ob-height" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Height (cm)
                  </label>
                  <input
                    id="ob-height"
                    type="number"
                    min={110}
                    max={240}
                    value={profile.heightCm ?? ''}
                    onChange={(e) => updateDraft({ heightCm: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="input-3d font-heading text-2xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ob-weight" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Current Weight (kg)
                  </label>
                  <input
                    id="ob-weight"
                    type="number"
                    min={30}
                    max={250}
                    step={0.5}
                    value={profile.weightKg ?? ''}
                    onChange={(e) => updateDraft({ weightKg: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="input-3d font-heading text-2xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="ob-target-weight" className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Target Weight (kg)
                  </label>
                  <input
                    id="ob-target-weight"
                    type="number"
                    min={30}
                    max={250}
                    step={0.5}
                    value={profile.targetWeightKg ?? ''}
                    onChange={(e) => updateDraft({ targetWeightKg: e.target.value === '' ? '' : Number(e.target.value) })}
                    className="input-3d font-heading text-2xl"
                  />
                </div>
              </div>
            )}

            {/* STEP 3: MOTIVATION AVATAR (6 3D TILT CARDS) */}
            {currentStep === 3 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" style={{ perspective: '1000px' }}>
                {HERO_THEMES.map((item) => {
                  const selected = profile.heroId === item.id;
                  return (
                    <TiltCard
                      key={item.id}
                      maxTilt={11}
                      popZ={selected ? 22 : 12}
                      onClick={() => updateDraft({ heroId: item.id })}
                      className="p-4 cursor-pointer transition-all duration-200"
                      style={{
                        borderColor: selected ? item.accent : undefined,
                        boxShadow: selected
                          ? `0 24px 48px -12px rgba(2,6,23,0.9), 0 0 30px ${item.glow}`
                          : undefined,
                        transform: selected ? 'perspective(900px) translateZ(18px) scale(1.03)' : undefined,
                      }}
                    >
                      {selected && (
                        <span
                          className="absolute top-3 right-3 z-20 w-7 h-7 rounded-full flex items-center justify-center text-slate-950 font-bold shadow-lg"
                          style={{ backgroundColor: item.accent }}
                        >
                          <Check className="h-4 w-4" />
                        </span>
                      )}

                      <div className="w-full aspect-square rounded-xl overflow-hidden recessed-3d mb-3">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-heading text-2xl text-white">{item.name}</h3>
                        <span
                          className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-white/10"
                          style={{ color: item.accent }}
                        >
                          {item.subtitle}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">"{item.quote}"</p>
                    </TiltCard>
                  );
                })}
              </div>
            )}

            {/* STEP 4: WORKOUT LOCATION */}
            {currentStep === 4 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {[
                  {
                    value: 'Home',
                    icon: Home,
                    badge: 'Bodyweight & Dumbbells',
                    desc: 'Zero commute. Built around push-ups, pull-ups, dumbbell presses, rows, and core circuits.',
                  },
                  {
                    value: 'Gym',
                    icon: Building2,
                    badge: 'Machines & Barbells',
                    desc: 'Full commercial gym equipment including barbells, cable stacks, leg press, and racks.',
                  },
                ].map(({ value, icon: Icon, badge, desc }) => {
                  const selected = profile.workoutLocation === value;
                  return (
                    <TiltCard
                      key={value}
                      onClick={() => updateDraft({ workoutLocation: value })}
                      className="p-6 cursor-pointer space-y-3"
                      style={{
                        borderColor: selected ? hero.accent : undefined,
                        boxShadow: selected ? `0 0 26px ${hero.glow}` : undefined,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="p-3 rounded-xl recessed-3d">
                          <Icon className="h-6 w-6" style={{ color: selected ? hero.accent : '#94A3B8' }} />
                        </div>
                        <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/10 text-slate-200">
                          {badge}
                        </span>
                      </div>
                      <h3 className="font-heading text-3xl text-white">{value} Workout</h3>
                      <p className="text-sm text-slate-300">{desc}</p>
                    </TiltCard>
                  );
                })}
              </div>
            )}

            {/* STEP 5: DIET PREFERENCE */}
            {currentStep === 5 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { value: 'Vegetarian', tag: 'Veg Only', desc: 'Strictly plant-based and dairy items. Zero meat, fish, or eggs.' },
                  { value: 'Non-Vegetarian', tag: 'Non-Veg Only', desc: 'Strictly lean poultry, fish, seafood, and high-protein meat meals.' },
                  { value: 'Eggitarian', tag: 'Veg + Eggs', desc: 'All vegetarian nutrition plus whole egg and egg-white meals.' },
                  { value: 'Both', tag: 'All Options', desc: 'Full 24-meal catalog combining vegetarian, egg, and non-veg items.' },
                ].map(({ value, tag, desc }) => {
                  const selected = profile.dietPreference === value;
                  return (
                    <TiltCard
                      key={value}
                      onClick={() => updateDraft({ dietPreference: value })}
                      className="p-5 cursor-pointer space-y-2"
                      style={{
                        borderColor: selected ? hero.accent : undefined,
                        boxShadow: selected ? `0 0 24px ${hero.glow}` : undefined,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Utensils className="h-4 w-4" style={{ color: selected ? hero.accent : '#94A3B8' }} />
                          <h3 className="font-heading text-2xl text-white">{value}</h3>
                        </div>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-slate-200">
                          {tag}
                        </span>
                      </div>
                      <p className="text-sm text-slate-300">{desc}</p>
                    </TiltCard>
                  );
                })}
              </div>
            )}

            {/* STEP 6: WEIGHT GOAL */}
            {currentStep === 6 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { value: 'Weight Loss', desc: 'TDEE - 500 kcal, 2.0 g/kg protein, 12-20 reps, short rest, higher volume.' },
                  { value: 'Maintain Weight', desc: 'Maintenance TDEE, 1.6 g/kg protein, balanced 10-12 rep hypertrophy.' },
                  { value: 'Weight Gain', desc: 'TDEE + 400 kcal, 1.8 g/kg protein, heavier 6-10 reps, longer rest.' },
                ].map(({ value, desc }) => {
                  const selected = profile.weightGoal === value;
                  return (
                    <TiltCard
                      key={value}
                      onClick={() => updateDraft({ weightGoal: value })}
                      className="p-5 cursor-pointer space-y-3"
                      style={{
                        borderColor: selected ? hero.accent : undefined,
                        boxShadow: selected ? `0 0 24px ${hero.glow}` : undefined,
                      }}
                    >
                      <Flame className="h-6 w-6" style={{ color: selected ? hero.accent : '#94A3B8' }} />
                      <h3 className="font-heading text-2xl text-white">{value}</h3>
                      <p className="text-xs text-slate-300 leading-relaxed">{desc}</p>
                    </TiltCard>
                  );
                })}
              </div>
            )}

            {/* STEP 7: TRAINING FREQUENCY */}
            {currentStep === 7 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { value: '2-3 days', split: 'Full Body Split', desc: 'Mon / Wed / Fri training with 4 explicit recovery days (factor 1.375).' },
                  { value: '4-5 days', split: 'PPL + Upper/Lower', desc: '5 focused sessions with Thursday & Sunday recovery (factor 1.55).' },
                  { value: '6 days', split: 'Push / Pull / Legs x2', desc: '6-day split with Sunday always dedicated to Rest & Recovery (factor 1.725).' },
                ].map(({ value, split, desc }) => {
                  const selected = profile.trainingFrequency === value;
                  return (
                    <TiltCard
                      key={value}
                      onClick={() => updateDraft({ trainingFrequency: value })}
                      className="p-5 cursor-pointer space-y-2.5"
                      style={{
                        borderColor: selected ? hero.accent : undefined,
                        boxShadow: selected ? `0 0 24px ${hero.glow}` : undefined,
                      }}
                    >
                      <Calendar className="h-6 w-6" style={{ color: selected ? hero.accent : '#94A3B8' }} />
                      <h3 className="font-heading text-3xl text-white">{value}</h3>
                      <p className="text-xs font-bold uppercase tracking-wider" style={{ color: hero.accent }}>
                        {split}
                      </p>
                      <p className="text-xs text-slate-300">{desc}</p>
                    </TiltCard>
                  );
                })}
              </div>
            )}

            {/* STEP 8: EXPERIENCE LEVEL */}
            {currentStep === 8 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { value: 'Beginner', desc: '2-3 working sets per exercise, accessible pacing, foundational form mastery.' },
                  { value: 'Intermediate', desc: '3-4 working sets per exercise, progressive overload and higher training density.' },
                  { value: 'Advanced', desc: '4-5 working sets per exercise, peak volume and shorter rest under fatigue.' },
                ].map(({ value, desc }) => {
                  const selected = profile.experienceLevel === value;
                  return (
                    <TiltCard
                      key={value}
                      onClick={() => updateDraft({ experienceLevel: value })}
                      className="p-5 cursor-pointer space-y-3"
                      style={{
                        borderColor: selected ? hero.accent : undefined,
                        boxShadow: selected ? `0 0 24px ${hero.glow}` : undefined,
                      }}
                    >
                      <Award className="h-6 w-6" style={{ color: selected ? hero.accent : '#94A3B8' }} />
                      <h3 className="font-heading text-3xl text-white">{value}</h3>
                      <p className="text-xs text-slate-300 leading-relaxed">{desc}</p>
                    </TiltCard>
                  );
                })}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {error && (
          <div role="alert" className="mt-5 p-3.5 rounded-xl bg-red-500/15 border border-red-400/40 text-sm text-red-300 font-medium">
            {error}
          </div>
        )}

        <div className="relative z-20 mt-8 pt-6 border-t border-white/10 flex items-center justify-between gap-4">
          <button type="button" onClick={handleBack} className="btn-3d-slate text-sm">
            <ArrowLeft className="h-4 w-4" />
            <span>{currentStep === 2 ? 'Back to Login' : 'Back'}</span>
          </button>

          <button type="button" onClick={handleNext} className="btn-3d text-sm sm:text-base">
            {currentStep === 8 ? (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Build My Plan</span>
              </>
            ) : (
              <>
                <span>Next Step</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  Dumbbell,
  Flame,
  Footprints,
  Plus,
  RefreshCw,
  Trash2,
  Utensils,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { calculateStepStats } from '@/services/calc';
import { TiltCard } from '@/components/TiltCard';
import { CalorieRing } from '@/components/CalorieRing';
import { WaterGlass } from '@/components/WaterGlass';
import { useCountUp } from '@/hooks/useCountUp';

function MacroBar({ label, consumed, target, color }) {
  const pct = Math.min(100, Math.round((consumed / Math.max(1, target)) * 100));
  return (
    <div className="recessed-3d p-3 rounded-xl space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-300">{label}</span>
        <span className="font-heading text-base text-white">
          {consumed} <span className="text-xs text-slate-400 font-sans">/ {target}g</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

const BADGE_STYLE = {
  veg: { label: 'VEG', classes: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40' },
  egg: { label: 'EGG', classes: 'bg-amber-500/20 text-amber-300 border-amber-400/40' },
  'non-veg': { label: 'NON-VEG', classes: 'bg-red-500/20 text-red-300 border-red-400/40' },
};

function getTodayName() {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[new Date().getDay()] || 'Monday';
}

export default function DashboardPage() {
  const { state, hero, refreshAllPlans, logFoodItem, removeFoodItem, drinkWater, setWaterAbsolute, notify } =
    useApp();

  const profile = state.profile;
  const targets = state.targets;
  const dailyLog = state.dailyLog;
  const foods = state.foods || [];
  const weeklySplit = state.weeklySplit || [];

  const stepStats = calculateStepStats(dailyLog?.steps || 0);
  const animatedSteps = useCountUp(stepStats.steps);

  if (state.loadingPlan || !targets) {
    return (
      <div className="space-y-6">
        <div className="glass-3d h-28 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-3d h-72 animate-pulse" />
          <div className="glass-3d h-72 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-3d h-64 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (state.planError) {
    return (
      <div className="glass-3d p-10 text-center space-y-4">
        <p className="text-red-400 font-semibold">{state.planError}</p>
        <button type="button" onClick={() => refreshAllPlans(profile)} className="btn-3d text-sm">
          <RefreshCw className="h-4 w-4" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const loggedFoods = dailyLog?.foods || [];
  const totals = loggedFoods.reduce(
    (acc, item) => ({
      calories: acc.calories + (Number(item.calories) || 0),
      protein: acc.protein + (Number(item.protein) || 0),
      carbs: acc.carbs + (Number(item.carbs) || 0),
      fat: acc.fat + (Number(item.fat) || 0),
      fiber: acc.fiber + (Number(item.fiber) || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  );

  const todayName = getTodayName();
  const todayWorkout = weeklySplit.find((d) => d.day === todayName) || weeklySplit[0];
  const completedTodayCount = todayWorkout
    ? (dailyLog.completedExercisesByDay?.[todayWorkout.day] || []).length
    : 0;

  const handleLogFood = async (food) => {
    await logFoodItem({
      name: food.name,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      fiber: food.fiber,
      dietType: food.dietType,
      source: 'Diet Plan',
    });
    notify({
      type: 'success',
      title: 'Logged to Today',
      message: `${food.name} (+${food.calories} kcal) added to your calorie ring.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Hero Motivational Banner */}
      <TiltCard maxTilt={6} popZ={8} className="p-5 sm:p-6" style={{ borderColor: `${hero.accent}55` }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={hero.image}
              alt={hero.name}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 shrink-0"
              style={{ borderColor: hero.accent, boxShadow: `0 0 22px ${hero.glow}` }}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/10"
                  style={{ color: hero.accent }}
                >
                  {hero.name} Theme
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-brand-orange/20 text-brand-orange">
                  {profile.weightGoal}
                </span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300">
                  {profile.dietPreference}
                </span>
              </div>
              <h1 className="font-heading text-3xl sm:text-4xl text-white mt-1.5">
                Welcome Back, {profile.userId}
              </h1>
              <p className="text-sm text-slate-300 italic">{hero.dashboardLine}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link to="/workout" className="btn-3d text-xs sm:text-sm">
              <span>Today's Workout</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/food-scan" className="btn-3d-blue text-xs sm:text-sm">
              <Camera className="h-4 w-4" />
              <span>AI Food Scan</span>
            </Link>
          </div>
        </div>
      </TiltCard>

      {/* Calorie Ring + Macros & Water Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TiltCard maxTilt={6} className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-brand-orange" />
              <h2 className="font-heading text-2xl text-white">Daily Calorie & Macro Ring</h2>
            </div>
            <span className="text-xs text-slate-400">
              BMR {targets.bmr} • TDEE {targets.tdee}
            </span>
          </div>

          <CalorieRing
            consumed={totals.calories}
            target={targets.calorieTarget}
            burned={stepStats.caloriesBurned}
          />

          <div className="grid grid-cols-2 gap-3">
            <MacroBar label="Protein" consumed={totals.protein} target={targets.proteinG} color="#F97316" />
            <MacroBar label="Carbs" consumed={totals.carbs} target={targets.carbsG} color="#2563EB" />
            <MacroBar label="Fat" consumed={totals.fat} target={targets.fatG} color="#EAB308" />
            <MacroBar label="Fiber" consumed={totals.fiber} target={targets.fiberG} color="#22C55E" />
          </div>
        </TiltCard>

        <div className="space-y-6">
          {/* Interactive Water Tracker */}
          <TiltCard maxTilt={6} className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-2xl text-white">Hydration Tracker</h2>
              <Link to="/water-reminder" className="text-xs font-semibold text-blue-400 hover:underline">
                Water Alarm Settings →
              </Link>
            </div>
            <WaterGlass
              waterMl={dailyLog.waterMl || 0}
              targetMl={targets.waterTargetMl}
              onDrink250={async () => {
                await drinkWater(250);
                notify({ type: 'info', title: '+250 ml Logged', message: 'Hydration updated.' });
              }}
              onDrink500={async () => {
                await drinkWater(500);
                notify({ type: 'info', title: '+500 ml Logged', message: 'Hydration updated.' });
              }}
              onReset={async () => {
                await setWaterAbsolute(0);
              }}
            />
          </TiltCard>

          {/* Step Counter & Today's Workout Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TiltCard maxTilt={9} className="p-5 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Step Counter
                </span>
                <Footprints className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="font-heading text-3xl text-white">{animatedSteps.toLocaleString()}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {stepStats.distanceKm} km • {stepStats.caloriesBurned} kcal burned
                </p>
              </div>
              <Link to="/steps" className="text-xs font-semibold text-blue-400 hover:underline">
                Open Live Motion Tracker →
              </Link>
            </TiltCard>

            <TiltCard maxTilt={9} className="p-5 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Today ({todayWorkout?.shortDay || 'Mon'})
                </span>
                <Dumbbell className="h-5 w-5 text-brand-orange" />
              </div>
              <div>
                <p className="font-heading text-2xl text-white truncate">
                  {todayWorkout?.muscleGroup || 'Training'}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {todayWorkout?.isRestDay
                    ? 'Active recovery & stretching'
                    : `${completedTodayCount} / ${todayWorkout?.exercises.length || 0} exercises done`}
                </p>
              </div>
              <Link to="/workout" className="text-xs font-semibold text-brand-orange hover:underline">
                Go to Workout Screen →
              </Link>
            </TiltCard>
          </div>
        </div>
      </div>

      {/* Strictly Filtered Diet Plan Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Utensils className="h-5 w-5" style={{ color: hero.accent }} />
            <div>
              <h2 className="font-heading text-3xl text-white">
                {profile.dietPreference} Diet Plan ({foods.length} Meals)
              </h2>
              <p className="text-xs text-slate-400">
                {profile.dietPreference === 'Vegetarian' && 'Strictly Vegetarian items only.'}
                {profile.dietPreference === 'Non-Vegetarian' && 'Strictly Non-Vegetarian items only.'}
                {profile.dietPreference === 'Eggitarian' && 'Vegetarian items plus Egg meals.'}
                {profile.dietPreference === 'Both' && 'All Vegetarian, Eggitarian, and Non-Vegetarian items.'}
              </p>
            </div>
          </div>

          <Link to="/account" className="text-xs font-semibold text-blue-400 hover:underline">
            Update Diet Preference in Account →
          </Link>
        </div>

        {foods.length === 0 ? (
          <div className="glass-3d p-8 text-center text-slate-400">
            No meals match your current filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {foods.map((food) => {
              const badge = BADGE_STYLE[food.dietType] || BADGE_STYLE.veg;
              return (
                <TiltCard key={food.id} maxTilt={8} popZ={10} className="overflow-hidden flex flex-col">
                  <div className="relative h-40 w-full bg-slate-900">
                    <img src={food.photo} alt={food.name} className="w-full h-full object-cover" />
                    <span className="absolute top-3 left-3 text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-slate-950/80 border border-white/15 text-white">
                      {food.mealSlot}
                    </span>
                    <span
                      className={`absolute top-3 right-3 text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border ${badge.classes}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="font-heading text-xl text-white">{food.name}</h3>
                      <p className="text-xs text-slate-400">{food.serving}</p>
                    </div>

                    <div className="grid grid-cols-5 gap-1 text-center recessed-3d p-2.5 rounded-xl">
                      <div>
                        <p className="font-heading text-lg text-brand-orange">{food.calories}</p>
                        <p className="text-[10px] text-slate-400">kcal</p>
                      </div>
                      <div>
                        <p className="font-heading text-lg text-white">{food.protein}g</p>
                        <p className="text-[10px] text-slate-400">Protein</p>
                      </div>
                      <div>
                        <p className="font-heading text-lg text-blue-400">{food.carbs}g</p>
                        <p className="text-[10px] text-slate-400">Carbs</p>
                      </div>
                      <div>
                        <p className="font-heading text-lg text-amber-400">{food.fat}g</p>
                        <p className="text-[10px] text-slate-400">Fat</p>
                      </div>
                      <div>
                        <p className="font-heading text-lg text-emerald-400">{food.fiber}g</p>
                        <p className="text-[10px] text-slate-400">Fiber</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLogFood(food)}
                      className="btn-3d w-full py-2.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Log this</span>
                    </button>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Today's Food Log Summary */}
      {loggedFoods.length > 0 && (
        <section className="glass-3d p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-2xl text-white">Today's Logged Food ({loggedFoods.length})</h3>
            <span className="text-xs font-semibold text-brand-orange">{totals.calories} kcal total</span>
          </div>
          <div className="space-y-2">
            {loggedFoods.map((entry) => (
              <div
                key={entry.id}
                className="recessed-3d p-3 rounded-xl flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {entry.name}{' '}
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-blue-300 ml-1">
                      {entry.source || 'Log'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">
                    {entry.calories} kcal • P {entry.protein}g • C {entry.carbs}g • F {entry.fat}g • Fiber {entry.fiber}g
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFoodItem(entry.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  aria-label={`Delete ${entry.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

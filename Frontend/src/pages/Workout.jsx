import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Clock,
  Dumbbell,
  Edit3,
  HeartPulse,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { getExerciseLibrary } from '@/services/api';
import { getWorkoutPrescription } from '@/services/calc';
import { TiltCard } from '@/components/TiltCard';
import { ConfettiBurst } from '@/components/ConfettiBurst';
import { ExerciseGif } from '@/components/ExerciseGif';

function getTodayName() {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[new Date().getDay()] || 'Monday';
}

function EditExerciseModal({ open, exercise, location, onClose, onSave }) {
  const [library, setLibrary] = useState([]);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [sets, setSets] = useState(3);
  const [reps, setReps] = useState('10-12');

  useEffect(() => {
    if (!open || !exercise) return;
    setSelectedId(exercise.id);
    setSets(exercise.sets);
    setReps(exercise.reps);
    setQuery('');
    getExerciseLibrary().then((list) => setLibrary(list));
  }, [open, exercise]);

  if (!open || !exercise) return null;

  const locFilter = location === 'Home' ? 'home' : 'gym';
  const filtered = library.filter((item) => {
    const matchesLoc = item.location === locFilter || item.location === 'both';
    const matchesSearch =
      item.name.toLowerCase().includes(query.toLowerCase()) ||
      item.muscleGroup.toLowerCase().includes(query.toLowerCase());
    return matchesLoc && matchesSearch;
  });

  const handleConfirm = (e) => {
    e.preventDefault();
    const chosen = library.find((item) => item.id === selectedId) || exercise;
    onSave({
      ...exercise,
      id: chosen.id,
      name: chosen.name,
      muscleGroup: chosen.muscleGroup,
      gif: chosen.gif,
      instructions: chosen.instructions,
      sets: Math.max(1, Math.min(10, Number(sets) || 3)),
      reps: reps.trim() || '10-12',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit or swap exercise"
    >
      <div className="glass-3d w-full max-w-lg p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-2xl text-white">Edit / Swap Exercise</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-sets" className="block text-xs font-semibold uppercase text-slate-300 mb-1">
                Sets
              </label>
              <input
                id="edit-sets"
                type="number"
                min={1}
                max={10}
                value={sets}
                onChange={(e) => setSets(Number(e.target.value))}
                className="input-3d font-heading text-xl"
              />
            </div>
            <div>
              <label htmlFor="edit-reps" className="block text-xs font-semibold uppercase text-slate-300 mb-1">
                Reps / Hold
              </label>
              <input
                id="edit-reps"
                type="text"
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                className="input-3d font-heading text-xl"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="swap-search" className="block text-xs font-semibold uppercase text-slate-300">
              Swap Exercise ({location} Library)
            </label>
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="swap-search"
                type="text"
                placeholder="Search by exercise or muscle..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="input-3d pl-10 text-sm"
              />
            </div>

            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
              {filtered.map((item) => {
                const isSelected = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center gap-3 transition-all ${
                      isSelected
                        ? 'border-brand-orange bg-brand-orange/15 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <img src={item.gif} alt={item.name} className="w-12 h-10 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{item.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {item.muscleGroup} • {item.level}
                      </p>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-brand-orange shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn-3d-slate text-sm">
              Cancel
            </button>
            <button type="submit" className="btn-3d text-sm">
              Save Exercise
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function WorkoutPage() {
  const { state, hero, toggleWorkoutExercise, saveWorkoutSplitEdit, refreshAllPlans, notify } = useApp();
  const profile = state.profile;
  const weeklySplit = state.weeklySplit || [];
  const completedByDay = state.dailyLog?.completedExercisesByDay || {};

  const [selectedDay, setSelectedDay] = useState(getTodayName());
  const [setChecklist, setSetChecklist] = useState({});
  const [editingTarget, setEditingTarget] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (!weeklySplit.length) return;
    // Sync per-set checklist from stored completedExercisesByDay
    setSetChecklist((prev) => {
      const next = { ...prev };
      weeklySplit.forEach((dayObj) => {
        const doneIds = completedByDay[dayObj.day] || [];
        dayObj.exercises.forEach((ex) => {
          const key = `${dayObj.day}::${ex.id}`;
          if (doneIds.includes(ex.id)) {
            next[key] = Array(ex.sets).fill(true);
          } else if (!next[key] || next[key].length !== ex.sets) {
            next[key] = Array(ex.sets).fill(false);
          }
        });
      });
      return next;
    });
  }, [weeklySplit, completedByDay]);

  if (state.loadingPlan) {
    return (
      <div className="space-y-4">
        <div className="glass-3d h-24 animate-pulse" />
        <div className="glass-3d h-64 animate-pulse" />
      </div>
    );
  }

  if (!weeklySplit.length) {
    return (
      <div className="glass-3d p-10 text-center space-y-4">
        <p className="text-slate-300">
          {state.planError ? `Could not load workout plan: ${state.planError}` : 'No workout split loaded yet.'}
        </p>
        <button type="button" onClick={() => refreshAllPlans(profile)} className="btn-3d text-sm">
          <RefreshCw className="h-4 w-4" />
          <span>Reload Plan</span>
        </button>
      </div>
    );
  }

  const activeDay = weeklySplit.find((d) => d.day === selectedDay) || weeklySplit[0];
  const prescription = getWorkoutPrescription(profile.weightGoal, profile.experienceLevel);

  const handleToggleSingleSet = async (dayName, exercise, setIdx) => {
    const key = `${dayName}::${exercise.id}`;
    const current = setChecklist[key] || Array(exercise.sets).fill(false);
    const updated = current.map((val, i) => (i === setIdx ? !val : val));
    setSetChecklist((prev) => ({ ...prev, [key]: updated }));

    const allSetsDone = updated.every(Boolean);
    const wasDone = (completedByDay[dayName] || []).includes(exercise.id);

    if (allSetsDone !== wasDone) {
      await toggleWorkoutExercise(dayName, exercise.id, allSetsDone);

      if (allSetsDone) {
        // Check if every exercise for this day is now finished -> trigger confetti!
        const nextDoneCount = activeDay.exercises.filter((ex) => {
          if (ex.id === exercise.id) return true;
          return (completedByDay[dayName] || []).includes(ex.id);
        }).length;

        if (nextDoneCount === activeDay.exercises.length) {
          setShowConfetti(true);
          setTimeout(() => setShowConfetti(false), 1800);
          notify({
            type: 'success',
            title: `${dayName} Workout Complete!`,
            message: `${hero.name} salutes your finish — every set checked off!`,
          });
        }
      }
    }
  };

  const handleSaveExerciseEdit = async (updatedEx) => {
    const nextSplit = weeklySplit.map((dayObj) => {
      if (dayObj.day !== activeDay.day) return dayObj;
      return {
        ...dayObj,
        exercises: dayObj.exercises.map((ex) =>
          ex.id === editingTarget.id ? { ...updatedEx, completedSets: Array(updatedEx.sets).fill(false) } : ex
        ),
      };
    });

    await saveWorkoutSplitEdit(nextSplit);
    setEditingTarget(null);
    notify({
      type: 'success',
      title: 'Workout Plan Updated',
      message: `${updatedEx.name} (${updatedEx.sets} sets × ${updatedEx.reps}) saved.`,
    });
  };

  const doneInDay = activeDay.exercises.filter((ex) =>
    (completedByDay[activeDay.day] || []).includes(ex.id)
  ).length;

  return (
    <div className="space-y-6">
      <ConfettiBurst active={showConfetti} />

      {/* Header */}
      <div className="glass-3d p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Dumbbell className="h-5 w-5" style={{ color: hero.accent }} />
            <h1 className="font-heading text-3xl sm:text-4xl text-white">Weekly Workout Split</h1>
          </div>
          <p className="text-sm text-slate-300 mt-0.5">
            {profile.trainingFrequency} • {profile.workoutLocation} • {profile.weightGoal} ({profile.experienceLevel})
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="recessed-3d px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-200">
            Style: <strong style={{ color: hero.accent }}>{prescription.styleTag}</strong>
          </span>
          <span className="recessed-3d px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-200">
            Target Reps: <strong className="text-white">{prescription.reps}</strong> • Rest{' '}
            <strong className="text-blue-400">{prescription.restSeconds}s</strong>
          </span>
        </div>
      </div>

      {/* Weekly Calendar Strip (Mon-Sun) */}
      <section aria-label="Monday to Sunday Split" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {weeklySplit.map((dayObj) => {
          const isSelected = dayObj.day === activeDay.day;
          const isToday = dayObj.day === getTodayName();
          const dayDoneCount = (completedByDay[dayObj.day] || []).length;

          return (
            <button
              key={dayObj.day}
              type="button"
              onClick={() => setSelectedDay(dayObj.day)}
              className="glass-3d p-3 text-left transition-all flex flex-col justify-between min-h-[104px]"
              style={{
                borderColor: isSelected ? hero.accent : undefined,
                boxShadow: isSelected ? `0 0 22px ${hero.glow}` : undefined,
              }}
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-heading text-lg text-white">{dayObj.day}</span>
                {isToday && (
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-600/30 text-blue-300">
                    Today
                  </span>
                )}
              </div>

              <div className="mt-2">
                {dayObj.isRestDay ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                    <HeartPulse className="h-3.5 w-3.5" />
                    Rest / Recovery
                  </span>
                ) : (
                  <p className="text-xs font-semibold text-slate-200 line-clamp-2">
                    {dayObj.muscleGroup}
                  </p>
                )}
              </div>

              {!dayObj.isRestDay && (
                <p className="text-[11px] text-slate-400 mt-2">
                  {dayDoneCount}/{dayObj.exercises.length} finished
                </p>
              )}
            </button>
          );
        })}
      </section>

      {/* Active Day Body */}
      {activeDay.isRestDay ? (
        <motion.div
          key={activeDay.day}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-3d p-8 text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-2xl recessed-3d mx-auto flex items-center justify-center text-emerald-400">
            <HeartPulse className="h-8 w-8" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
              {activeDay.day} • Scheduled Recovery
            </span>
            <h2 className="font-heading text-4xl text-white mt-1">Rest & Recovery Day</h2>
            <p className="text-sm text-slate-300 max-w-lg mx-auto mt-1">
              Tissue repair and nervous system recovery happen today. Follow these mobility & stretching tips:
            </p>
          </div>
          <div className="max-w-xl mx-auto space-y-2.5 text-left">
            {(activeDay.recoveryTips || []).map((tip) => (
              <div key={tip} className="recessed-3d p-3.5 rounded-xl text-sm text-slate-200 flex items-start gap-2.5">
                <Sparkles className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </motion.div>
      ) : (
        <div className="space-y-4">
          <div className="glass-3d p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-3xl text-white">
                {activeDay.day}: {activeDay.muscleGroup}
              </h2>
              <p className="text-xs text-slate-400">
                Complete every set below to flip the exercise card to Done. Tap Edit to swap exercises or change sets/reps.
              </p>
            </div>
            <div className="recessed-3d px-4 py-2 rounded-xl font-heading text-xl text-emerald-400">
              {doneInDay} / {activeDay.exercises.length} Exercises Done
            </div>
          </div>

          <div className="space-y-4">
            {activeDay.exercises.map((ex) => {
              const key = `${activeDay.day}::${ex.id}`;
              const setsState = setChecklist[key] || Array(ex.sets).fill(false);
              const isDone = setsState.length > 0 && setsState.every(Boolean);

              return (
                <motion.div
                  key={key}
                  animate={{ rotateX: isDone ? [0, 8, 0] : 0 }}
                  transition={{ duration: 0.35 }}
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <TiltCard
                    maxTilt={5}
                    popZ={8}
                    className="p-4 sm:p-5 transition-all"
                    style={{
                      borderColor: isDone ? '#22C55E' : undefined,
                      background: isDone
                        ? 'linear-gradient(155deg, rgba(20, 83, 45, 0.38) 0%, rgba(15, 23, 42, 0.92) 100%)'
                        : undefined,
                    }}
                  >
                    <div className="flex flex-col md:flex-row gap-5 items-stretch md:items-center">
                      {/* Exercise Animated GIF beside card */}
                      <div className="w-full md:w-48 h-36 rounded-xl overflow-hidden recessed-3d shrink-0 border border-white/10 relative">
                        <ExerciseGif name={ex.name} fallbackUrl={ex.gif} />
                        <span className="absolute top-2 left-2 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-950/80 text-white border border-white/10">
                          Form GIF
                        </span>
                      </div>

                      {/* Details & Per-Set Checklist */}
                      <div className="flex-1 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: hero.accent }}>
                                {ex.muscleGroup}
                              </span>
                              {ex.supersetLabel && (
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-brand-orange/20 text-brand-orange">
                                  {ex.supersetLabel}
                                </span>
                              )}
                              {isDone && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Completed
                                </span>
                              )}
                            </div>
                            <h3 className={`font-heading text-2xl text-white ${isDone ? 'line-through text-slate-400' : ''}`}>
                              {ex.name}
                            </h3>
                          </div>

                          <button
                            type="button"
                            onClick={() => setEditingTarget(ex)}
                            className="btn-3d-slate text-xs py-2 px-3 shrink-0"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit / Swap</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span className="recessed-3d px-3 py-1.5 rounded-lg font-semibold text-white">
                            {ex.sets} sets × {ex.reps} reps
                          </span>
                          <span className="recessed-3d px-3 py-1.5 rounded-lg font-semibold text-blue-300 inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            Rest: {ex.restSeconds}s
                          </span>
                        </div>

                        {/* Per-set checklist */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {setsState.map((checked, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleToggleSingleSet(activeDay.day, ex, idx)}
                              aria-pressed={checked}
                              className={`px-3 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 transition-all ${
                                checked
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                  : 'bg-white/5 border-white/15 text-slate-300 hover:border-white/35'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                                  checked ? 'bg-emerald-500 border-emerald-400 text-slate-950' : 'border-slate-500'
                                }`}
                              >
                                {checked && <Check className="h-3 w-3" />}
                              </span>
                              <span>Set {idx + 1}</span>
                            </button>
                          ))}
                        </div>

                        <p className="text-xs text-slate-400">{ex.instructions}</p>
                      </div>
                    </div>
                  </TiltCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      <EditExerciseModal
        open={!!editingTarget}
        exercise={editingTarget}
        location={profile.workoutLocation}
        onClose={() => setEditingTarget(null)}
        onSave={handleSaveExerciseEdit}
      />

      <p className="text-center text-xs text-slate-500 pt-2">
        Exercise GIFs by AscendAPI
      </p>
    </div>
  );
}

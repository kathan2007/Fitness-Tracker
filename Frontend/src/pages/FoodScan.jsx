import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, Plus, Sparkles, Trash2, Upload, Utensils, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { analyzeFoodPhoto } from '@/services/api';
import { TiltCard } from '@/components/TiltCard';

export default function FoodScanPage() {
  const fileRef = useRef(null);
  const { state, hero, logFoodItem, removeFoodItem, notify } = useApp();

  const [previewUrl, setPreviewUrl] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      setError('Please choose a valid image file (JPG, PNG, or WEBP).');
      return;
    }

    setError(null);
    setAnalysis(null);
    setPreviewUrl(URL.createObjectURL(file));
    setScanning(true);

    try {
      const res = await analyzeFoodPhoto(file);
      setAnalysis({ ...res });
      notify({
        type: 'success',
        title: 'AI Scan Complete',
        message: `Detected "${res.name}" (${Math.round(res.confidence * 100)}% confidence).`,
      });
    } catch (err) {
      setError(err?.message || 'Unable to analyze food photo. Please try again.');
    } finally {
      setScanning(false);
    }
  };

  const resetScan = () => {
    setPreviewUrl(null);
    setAnalysis(null);
    setError(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSaveToDiary = async () => {
    if (!analysis) return;
    setSaving(true);
    try {
      await logFoodItem({
        name: analysis.name.trim() || 'Scanned Meal',
        calories: Math.max(0, Number(analysis.calories) || 0),
        protein: Math.max(0, Number(analysis.protein) || 0),
        carbs: Math.max(0, Number(analysis.carbs) || 0),
        fat: Math.max(0, Number(analysis.fat) || 0),
        fiber: Math.max(0, Number(analysis.fiber) || 0),
        source: 'AI Food Scan',
      });
      notify({
        type: 'success',
        title: 'Saved to Diary',
        message: `${analysis.name} (+${analysis.calories} kcal) updated your Dashboard.`,
      });
      resetScan();
    } finally {
      setSaving(false);
    }
  };

  const diary = state.dailyLog?.foods || [];
  const diaryCalories = diary.reduce((s, f) => s + (Number(f.calories) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="glass-3d p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl recessed-3d">
            <Camera className="h-6 w-6" style={{ color: hero.accent }} />
          </div>
          <div>
            <h1 className="font-heading text-3xl sm:text-4xl text-white">AI Food Photo Scanner</h1>
            <p className="text-sm text-slate-300">
              Snap or upload any meal photo, edit macros if needed, and save directly to today's diary.
            </p>
          </div>
        </div>

        {previewUrl && (
          <button type="button" onClick={resetScan} className="btn-3d-slate text-xs py-2.5 px-4">
            <X className="h-4 w-4" />
            <span>Clear Photo</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Camera / Upload Panel */}
        <TiltCard maxTilt={5} className="p-6 space-y-4">
          <h2 className="font-heading text-2xl text-white">1. Capture or Upload Meal</h2>

          {!previewUrl ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleFile(f);
              }}
              className="recessed-3d rounded-2xl border-2 border-dashed border-white/15 hover:border-brand-orange/60 transition-colors p-10 text-center space-y-4"
            >
              <div className="w-16 h-16 rounded-2xl glass-3d mx-auto flex items-center justify-center text-brand-orange">
                <Upload className="h-7 w-7" />
              </div>
              <div>
                <p className="font-semibold text-white">Drag & drop a meal photo here</p>
                <p className="text-xs text-slate-400 mt-1">
                  Supports mobile camera capture or desktop image upload
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="btn-3d text-sm"
                >
                  <Camera className="h-4 w-4" />
                  <span>Open Camera / Upload Photo</span>
                </button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
            </div>
          ) : (
            <div className="relative rounded-2xl overflow-hidden recessed-3d border border-white/15">
              <img src={previewUrl} alt="Meal preview" className="w-full h-72 object-cover" />
              {scanning && (
                <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-full border-4 border-brand-orange border-t-transparent animate-spin" />
                  <p className="font-heading text-2xl text-white tracking-wider">
                    Scanning Food Photo...
                  </p>
                </div>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-red-400 font-medium">
              {error}
            </p>
          )}
        </TiltCard>

        {/* Editable AI Results Panel */}
        <TiltCard maxTilt={5} className="p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-2xl text-white flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-400" />
                <span>2. Review & Edit Macros</span>
              </h2>
              {analysis && (
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                  {Math.round(analysis.confidence * 100)}% Confidence
                </span>
              )}
            </div>

            {!analysis && !scanning && (
              <div className="recessed-3d p-8 rounded-2xl text-center space-y-2">
                <p className="text-sm font-semibold text-slate-300">Waiting for a food photo</p>
                <p className="text-xs text-slate-400">
                  Upload a photo on the left to inspect and edit calories, protein, carbs, fat, and fiber.
                </p>
              </div>
            )}

            {scanning && (
              <div className="space-y-3">
                <div className="h-12 rounded-xl bg-white/5 animate-pulse" />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="h-20 rounded-xl bg-white/5 animate-pulse" />
                  ))}
                </div>
              </div>
            )}

            {analysis && !scanning && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="ai-food-name" className="block text-xs font-bold uppercase text-slate-400 mb-1">
                    Food Name
                  </label>
                  <input
                    id="ai-food-name"
                    type="text"
                    value={analysis.name}
                    onChange={(e) => setAnalysis({ ...analysis, name: e.target.value })}
                    className="input-3d font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { key: 'calories', label: 'Calories (kcal)' },
                    { key: 'protein', label: 'Protein (g)' },
                    { key: 'carbs', label: 'Carbs (g)' },
                    { key: 'fat', label: 'Fat (g)' },
                    { key: 'fiber', label: 'Fiber (g)' },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label htmlFor={`ai-${key}`} className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                        {label}
                      </label>
                      <input
                        id={`ai-${key}`}
                        type="number"
                        min={0}
                        value={analysis[key]}
                        onChange={(e) => setAnalysis({ ...analysis, [key]: Number(e.target.value) })}
                        className="input-3d font-heading text-xl"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {analysis && !scanning && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveToDiary}
              className="btn-3d w-full text-base"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>{saving ? 'Saving...' : 'Save to Diary'}</span>
            </button>
          )}
        </TiltCard>
      </div>

      {/* Today's Diet Diary */}
      <section className="glass-3d p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Utensils className="h-5 w-5 text-brand-orange" />
            <h2 className="font-heading text-3xl text-white">Today's Diet Diary</h2>
          </div>
          <span className="recessed-3d px-3.5 py-1.5 rounded-xl font-heading text-xl text-brand-orange">
            {diaryCalories.toLocaleString()} kcal logged
          </span>
        </div>

        {diary.length === 0 ? (
          <div className="recessed-3d p-8 rounded-2xl text-center text-sm text-slate-400">
            No meals logged yet today. Scan a meal photo above or tap "Log this" on your Dashboard diet plan.
          </div>
        ) : (
          <div className="space-y-2.5">
            {diary.map((item) => (
              <div
                key={item.id}
                className="recessed-3d p-4 rounded-xl flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">
                    {item.name}{' '}
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-blue-300 ml-1">
                      {item.source || 'Diary'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {item.calories} kcal • Protein {item.protein}g • Carbs {item.carbs}g • Fat {item.fat}g • Fiber {item.fiber}g
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFoodItem(item.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  aria-label={`Remove ${item.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

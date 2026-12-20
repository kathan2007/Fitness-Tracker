import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { getHeroById } from '@/assets';
import * as api from '@/services/api';

const STORAGE_KEY = 'fitness_tracker_app_state_v1';

const initialState = {
  token: null,
  profile: null,
  onboardingStep: 2,
  maxUnlockedStep: 2, // Enforces strict sequential onboarding (no skipping ahead)
  targets: null,
  weeklySplit: [],
  foods: [],
  dailyLog: {
    date: new Date().toISOString().slice(0, 10),
    foods: [],
    waterMl: 0,
    steps: 0,
    completedExercisesByDay: {},
  },
  loadingPlan: false,
  planError: null,
  toasts: [],
};

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw);
    return {
      ...initialState,
      token: parsed.token || null,
      profile: parsed.profile || null,
      onboardingStep: parsed.onboardingStep || 2,
      maxUnlockedStep: parsed.maxUnlockedStep || 2,
      dailyLog: parsed.dailyLog || initialState.dailyLog,
    };
  } catch {
    return initialState;
  }
}

function reducer(state, action) {
  switch (action.type) {
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        token: action.payload.token,
        profile: action.payload.profile,
        onboardingStep: action.payload.profile.onboardingComplete ? 8 : 2,
        maxUnlockedStep: action.payload.profile.onboardingComplete ? 8 : 2,
      };

    case 'LOGOUT':
      return {
        ...initialState,
      };

    case 'UPDATE_DRAFT_PROFILE':
      return {
        ...state,
        profile: state.profile
          ? { ...state.profile, ...action.payload }
          : { ...api.buildDefaultProfile('athlete_01'), ...action.payload },
      };

    case 'SET_ONBOARDING_STEP': {
      const nextStep = Math.max(2, Math.min(8, action.payload));
      return {
        ...state,
        onboardingStep: nextStep,
        maxUnlockedStep: Math.max(state.maxUnlockedStep, nextStep),
      };
    }

    case 'COMPLETE_ONBOARDING':
      return {
        ...state,
        profile: action.payload,
        onboardingStep: 8,
        maxUnlockedStep: 8,
      };

    case 'SET_PLAN_LOADING':
      return { ...state, loadingPlan: action.payload, planError: null };

    case 'SET_PLAN_ERROR':
      return { ...state, loadingPlan: false, planError: action.payload };

    case 'SET_HYDRATED_DATA':
      return {
        ...state,
        loadingPlan: false,
        planError: null,
        targets: action.payload.targets,
        weeklySplit: action.payload.weeklySplit,
        foods: action.payload.foods,
        dailyLog: action.payload.dailyLog,
      };

    case 'ADD_FOOD_LOG':
      return {
        ...state,
        dailyLog: {
          ...state.dailyLog,
          foods: [action.payload, ...(state.dailyLog.foods || [])],
        },
      };

    case 'REMOVE_FOOD_LOG':
      return {
        ...state,
        dailyLog: {
          ...state.dailyLog,
          foods: (state.dailyLog.foods || []).filter((f) => f.id !== action.payload),
        },
      };

    case 'SET_WATER':
      return {
        ...state,
        dailyLog: {
          ...state.dailyLog,
          waterMl: Math.max(0, action.payload),
        },
      };

    case 'SET_STEPS':
      return {
        ...state,
        dailyLog: {
          ...state.dailyLog,
          steps: Math.max(0, action.payload),
        },
      };

    case 'SET_WEEKLY_SPLIT':
      return {
        ...state,
        weeklySplit: action.payload,
      };

    case 'TOGGLE_EXERCISE_STATE': {
      const { day, exerciseId, completed } = action.payload;
      const prevMap = state.dailyLog.completedExercisesByDay || {};
      const dayIds = prevMap[day] || [];
      const nextIds = completed
        ? Array.from(new Set([...dayIds, exerciseId]))
        : dayIds.filter((id) => id !== exerciseId);

      return {
        ...state,
        dailyLog: {
          ...state.dailyLog,
          completedExercisesByDay: { ...prevMap, [day]: nextIds },
        },
      };
    }

    case 'UPDATE_ACCOUNT_SUCCESS':
      return {
        ...state,
        profile: action.payload,
      };

    case 'ADD_TOAST':
      return {
        ...state,
        toasts: [
          ...state.toasts,
          { ...action.payload, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
        ],
      };

    case 'REMOVE_TOAST':
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.payload),
      };

    default:
      return state;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);

  // Persist core user/onboarding/daily state to localStorage
  useEffect(() => {
    const toPersist = {
      token: state.token,
      profile: state.profile,
      onboardingStep: state.onboardingStep,
      maxUnlockedStep: state.maxUnlockedStep,
      dailyLog: state.dailyLog,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
  }, [state.token, state.profile, state.onboardingStep, state.maxUnlockedStep, state.dailyLog]);

  // Apply the selected Hero's accent theme globally to CSS custom properties
  useEffect(() => {
    const hero = getHeroById(state.profile?.heroId || 'goku');
    const root = document.documentElement;
    root.style.setProperty('--hero-accent', hero.accent);
    root.style.setProperty('--hero-secondary', hero.secondary);
    root.style.setProperty('--hero-glow', hero.glow);
  }, [state.profile?.heroId]);

  const notify = useCallback((toast) => {
    dispatch({ type: 'ADD_TOAST', payload: toast });
  }, []);

  const dismissToast = useCallback((id) => {
    dispatch({ type: 'REMOVE_TOAST', payload: id });
  }, []);

  // Load targets, split, strictly filtered foods, and daily log whenever profile updates
  const refreshAllPlans = useCallback(async (profileToLoad) => {
    if (!profileToLoad || !profileToLoad.onboardingComplete) return;
    dispatch({ type: 'SET_PLAN_LOADING', payload: true });
    try {
      const dailyLog = await api.getDailyLog(profileToLoad.userId);
      const [planRes, foods] = await Promise.all([
        api.getPlan(profileToLoad, dailyLog.completedExercisesByDay || {}),
        api.getFoods(profileToLoad.dietPreference),
      ]);

      dispatch({
        type: 'SET_HYDRATED_DATA',
        payload: {
          targets: planRes.targets,
          weeklySplit: planRes.weeklySplit,
          foods,
          dailyLog,
        },
      });
    } catch (err) {
      if (err?.status === 401) {
        localStorage.removeItem('ft_auth_token');
        localStorage.removeItem('ft_refresh_token');
        localStorage.removeItem(STORAGE_KEY);
        dispatch({ type: 'LOGOUT' });
        return;
      }
      dispatch({ type: 'SET_PLAN_ERROR', payload: err?.message || 'Failed to load fitness plan.' });
    }
  }, []);

  useEffect(() => {
    if (state.token && state.profile?.onboardingComplete) {
      refreshAllPlans(state.profile);
    }
  }, [state.token, state.profile?.onboardingComplete, state.profile?.userId, refreshAllPlans]);

  const loginUser = async (userId) => {
    const res = await api.login(userId);
    dispatch({ type: 'LOGIN_SUCCESS', payload: res });
    return res;
  };

  const logoutUser = () => {
    localStorage.removeItem('ft_auth_token');
    localStorage.removeItem('ft_refresh_token');
    localStorage.removeItem(STORAGE_KEY);
    dispatch({ type: 'LOGOUT' });
  };

  const updateDraft = (patch) => {
    dispatch({ type: 'UPDATE_DRAFT_PROFILE', payload: patch });
  };

  const setOnboardingStep = (step) => {
    dispatch({ type: 'SET_ONBOARDING_STEP', payload: step });
  };

  const finishOnboarding = async (finalProfile) => {
    const saved = await api.saveProfile(finalProfile);
    dispatch({ type: 'COMPLETE_ONBOARDING', payload: saved });
    await refreshAllPlans(saved);
    return saved;
  };

  const logFoodItem = async (foodEntry) => {
    if (!state.profile) return;
    const saved = await api.saveFoodLog(state.profile.userId, foodEntry);
    dispatch({ type: 'ADD_FOOD_LOG', payload: saved });
    return saved;
  };

  const removeFoodItem = async (id) => {
    dispatch({ type: 'REMOVE_FOOD_LOG', payload: id });
    await api.deleteFoodLog(id);
  };

  const drinkWater = async (deltaMl) => {
    if (!state.profile) return;
    const nextMl = Math.max(0, (state.dailyLog.waterMl || 0) + deltaMl);
    dispatch({ type: 'SET_WATER', payload: nextMl });
    await api.updateWater(state.profile.userId, nextMl);
  };

  const setWaterAbsolute = async (ml) => {
    if (!state.profile) return;
    dispatch({ type: 'SET_WATER', payload: ml });
    await api.updateWater(state.profile.userId, ml);
  };

  const setStepsCount = async (steps) => {
    if (!state.profile) return;
    const clean = Math.max(0, Math.round(steps));
    dispatch({ type: 'SET_STEPS', payload: clean });
    await api.updateSteps(state.profile.userId, clean);
  };

  const toggleWorkoutExercise = async (day, exerciseId, completed) => {
    if (!state.profile) return;
    dispatch({ type: 'TOGGLE_EXERCISE_STATE', payload: { day, exerciseId, completed } });
    await api.toggleExercise(state.profile.userId, day, exerciseId, completed);
  };

  const saveWorkoutSplitEdit = async (nextWeeklySplit) => {
    if (!state.profile) return;
    dispatch({ type: 'SET_WEEKLY_SPLIT', payload: nextWeeklySplit });
    await api.updateWorkoutPlan(state.profile.userId, nextWeeklySplit);
  };

  const saveAccountSettings = async (previousUserId, updatedProfile) => {
    const saved = await api.updateAccount(previousUserId, updatedProfile);
    dispatch({ type: 'UPDATE_ACCOUNT_SUCCESS', payload: saved });
    await refreshAllPlans(saved);
    return saved;
  };

  return (
    <AppContext.Provider
      value={{
        state,
        hero: getHeroById(state.profile?.heroId || 'goku'),
        loginUser,
        logoutUser,
        updateDraft,
        setOnboardingStep,
        finishOnboarding,
        refreshAllPlans,
        logFoodItem,
        removeFoodItem,
        drinkWater,
        setWaterAbsolute,
        setStepsCount,
        toggleWorkoutExercise,
        saveWorkoutSplitEdit,
        saveAccountSettings,
        notify,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '@/context/AppContext';

export function ProtectedRoute() {
  const { state } = useApp();
  const location = useLocation();

  if (!state.token || !state.profile) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!state.profile.onboardingComplete && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}

export function GuestRoute() {
  const { state } = useApp();

  if (state.token && state.profile?.onboardingComplete) {
    return <Navigate to="/dashboard" replace />;
  }
  if (state.token && state.profile && !state.profile.onboardingComplete) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
}

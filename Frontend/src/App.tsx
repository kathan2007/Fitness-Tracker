import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from '@/context/AppContext';
import { WaterReminderProvider } from '@/context/WaterReminderContext';
import { ToastContainer } from '@/components/ToastContainer';
import { GuestRoute, ProtectedRoute } from '@/components/ProtectedRoute';
import AppLayout from '@/components/AppLayout';
import LoginPage from '@/pages/Login';
import OnboardingPage from '@/pages/Onboarding';
import DashboardPage from '@/pages/Dashboard';
import WorkoutPage from '@/pages/Workout';
import FoodScanPage from '@/pages/FoodScan';
import StepCounterPage from '@/pages/StepCounter';
import WaterReminderPage from '@/pages/WaterReminder';
import WeeklyReportPage from '@/pages/WeeklyReport';
import AccountPage from '@/pages/Account';

export default function App() {
  return (
    <AppProvider>
      <WaterReminderProvider>
        <BrowserRouter>
          <ToastContainer />

          <Routes>
            {/* Step 1: Login */}
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
            </Route>

            {/* Protected: Onboarding Steps 2-8 + Main App */}
            <Route element={<ProtectedRoute />}>
              <Route path="/onboarding" element={<OnboardingPage />} />

              <Route element={<AppLayout />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/workout" element={<WorkoutPage />} />
                <Route path="/food-scan" element={<FoodScanPage />} />
                <Route path="/steps" element={<StepCounterPage />} />
                <Route path="/water-reminder" element={<WaterReminderPage />} />
                <Route path="/weekly-report" element={<WeeklyReportPage />} />
                <Route path="/account" element={<AccountPage />} />
              </Route>
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </WaterReminderProvider>
    </AppProvider>
  );
}

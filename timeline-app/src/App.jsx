import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import useAuthStore from './store/useAuthStore';

// Screens & Layouts
import LoginScreen from './features/auth/LoginScreen';
import AuthGuard from './features/auth/AuthGuard';
import AppLayout from './layouts/AppLayout';
import DashboardScreen from './features/dashboard/DashboardScreen';
import TimelineScreen from './features/timeline/TimelineScreen';
import TaskBoard from './features/milestones/TaskBoard';
import MilestoneJourney from './features/milestones/MilestoneJourney';
import AccountScreen from './features/account/AccountScreen';

function App() {
  const initAuthListener = useAuthStore((state) => state.initAuthListener);

  useEffect(() => {
    // Start listening to Firebase Auth state as soon as the app mounts
    const unsubscribe = initAuthListener();
    return () => unsubscribe();
  }, [initAuthListener]);

  return (
    <BrowserRouter>
      {/* Global Toast Notifications for the whole app */}
      <Toaster position="top-right" richColors />

      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginScreen />} />

        {/* Protected Group Routes */}
        <Route element={<AuthGuard />}>

          {/* Module 2: Shared Layout */}
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardScreen />} />
            <Route path="/board" element={<TaskBoard />} />
            <Route path="/timeline" element={<TimelineScreen />} />
            <Route path="/journey" element={<MilestoneJourney />} />
            <Route path="/account" element={<AccountScreen />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

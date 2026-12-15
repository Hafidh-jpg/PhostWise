/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AuthProvider } from './context/AuthContext';
import { PostwiseProvider } from './context/PostwiseContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthModal } from './components/AuthModal';
import { Layout } from './components/Layout';
import { SmoothScroll } from './components/SmoothScroll';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PlannerPage } from './pages/PlannerPage';
import { OptimalTimePage } from './pages/OptimalTimePage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { ContentGalleryPage } from './pages/ContentGalleryPage';
import { SettingsPage } from './pages/SettingsPage';

function AnimatedRoutes() {
  const location = useLocation();
  const routeGroupKey =
    location.pathname === '/'
      ? 'landing'
      : location.pathname === '/login'
        ? 'login'
        : 'workspace';

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={routeGroupKey}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        <Routes location={location}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/calendar" element={<Navigate to="/dashboard" replace />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/gallery" element={<ContentGalleryPage />} />
            <Route path="/optimal-time" element={<OptimalTimePage />} />
            <Route path="/ai-assistant" element={<AiAssistantPage />} />
            <Route path="/analytics" element={<Navigate to="/dashboard" replace />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <PostwiseProvider>
            <BrowserRouter>
              <SmoothScroll />
              <AnimatedRoutes />
              <AuthModal />
            </BrowserRouter>
          </PostwiseProvider>
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

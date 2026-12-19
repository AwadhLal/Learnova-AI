import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import StudyToolsWidget from './components/common/StudyToolsWidget';
import LandingPage from './pages/LandingPage';
import { useAuth } from './context/AuthContext';

// Lazy-loaded pages for fast initial load
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const CourseCatalogPage = lazy(() => import('./pages/CourseCatalogPage'));
const CourseDetailPage = lazy(() => import('./pages/CourseDetailPage'));
const LearningPlayerPage = lazy(() => import('./pages/LearningPlayerPage'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const AITutorPage = lazy(() => import('./pages/AITutorPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminCourseManager = lazy(() => import('./pages/admin/AdminCourseManager'));
const AdminStudentManager = lazy(() => import('./pages/admin/AdminStudentManager'));
const AdminPaymentLogs = lazy(() => import('./pages/admin/AdminPaymentLogs'));
const AdminAITools = lazy(() => import('./pages/admin/AdminAITools'));
const AdminCurriculumManager = lazy(() => import('./pages/admin/AdminCurriculumManager'));

const PageLoader = () => (
  <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
    Loading...
  </div>
);

const StudentRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user || user.role !== 'admin') return <Navigate to="/admin/login" replace />;
  return children;
};

function App() {
  const location = useLocation();
  const isLearningPlayer = location.pathname.includes('/learn');

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
      {!isLearningPlayer && <Navbar />}

      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/courses" element={<CourseCatalogPage />} />
            <Route path="/courses/:idOrSlug" element={<CourseDetailPage />} />
            <Route path="/ai-tools" element={<AITutorPage />} />

            {/* Student Protected Routes */}
            <Route path="/dashboard" element={<StudentRoute><StudentDashboard /></StudentRoute>} />
            <Route path="/profile" element={<StudentRoute><ProfilePage /></StudentRoute>} />
            <Route path="/course/:courseId/learn" element={<StudentRoute><LearningPlayerPage /></StudentRoute>} />

            {/* Admin Protected Routes */}
            <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/courses" element={<AdminRoute><AdminCourseManager /></AdminRoute>} />
            <Route path="/admin/courses/:courseId/curriculum" element={<AdminRoute><AdminCurriculumManager /></AdminRoute>} />
            <Route path="/admin/students" element={<AdminRoute><AdminStudentManager /></AdminRoute>} />
            <Route path="/admin/payments" element={<AdminRoute><AdminPaymentLogs /></AdminRoute>} />
            <Route path="/admin/ai-tools" element={<AdminRoute><AdminAITools /></AdminRoute>} />

            {/* Catch-all fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      {!isLearningPlayer && <Footer />}
      <StudyToolsWidget />
    </div>
  );
}

export default App;

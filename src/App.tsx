import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ReactNode } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ToastContainer } from '@/components/ui/Toast';
import { FullPageSpinner } from '@/components/ui/Feedback';

// Public
import { PublicLayout } from '@/components/layout/PublicLayout';
import { HomePage } from '@/pages/HomePage';
import { CoursesPage } from '@/pages/CoursesPage';
import { CourseDetailPage } from '@/pages/CourseDetailPage';
import { LoginPage } from '@/pages/LoginPage';
import { SignupPage } from '@/pages/SignupPage';

// Student
import { StudentLayout } from '@/pages/student/StudentLayout';
import { StudentDashboard } from '@/pages/student/StudentDashboard';
import { MyCoursesPage } from '@/pages/student/MyCoursesPage';
import { PaymentHistoryPage } from '@/pages/student/PaymentHistoryPage';
import { SupportPage } from '@/pages/student/SupportPage';
import { NotificationsPage } from '@/pages/student/NotificationsPage';
import { ProfilePage } from '@/pages/student/ProfilePage';
import { LearningPage } from '@/pages/student/LearningPage';

// Admin
import { AdminLayout } from '@/pages/admin/AdminLayout';
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { AdminStudents } from '@/pages/admin/AdminStudents';
import { AdminCourses } from '@/pages/admin/AdminCourses';
import { AdminMentors } from '@/pages/admin/AdminMentors';
import { AdminPayments } from '@/pages/admin/AdminPayments';
import { AdminContent } from '@/pages/admin/AdminContent';
import { AdminProblems } from '@/pages/admin/AdminProblems';
import { AdminReports } from '@/pages/admin/AdminReports';

// Mentor
import { MentorLayout } from '@/pages/mentor/MentorLayout';
import { MentorDashboard } from '@/pages/mentor/MentorDashboard';

function RequireAuth({ children, roles }: { children: ReactNode; roles?: string[] }) {
  const { user, role, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner label="Loading..." />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && role && !roles.includes(role)) {
    const dest = role === 'admin' ? '/admin' : role === 'mentor' ? '/mentor' : '/dashboard';
    return <Navigate to={dest} replace />;
  }
  return <>{children}</>;
}

function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const { user, role, loading } = useAuth();
  if (loading) return <FullPageSpinner label="Loading..." />;
  if (user) {
    const dest = role === 'admin' ? '/admin' : role === 'mentor' ? '/mentor' : '/dashboard';
    return <Navigate to={dest} replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/:slug" element={<CourseDetailPage />} />
          </Route>

          {/* Auth routes */}
          <Route path="/login" element={<RedirectIfAuthed><LoginPage /></RedirectIfAuthed>} />
          <Route path="/signup" element={<RedirectIfAuthed><SignupPage /></RedirectIfAuthed>} />
          <Route path="/admin-login" element={<RedirectIfAuthed><LoginPage /></RedirectIfAuthed>} />

          {/* Student routes */}
          <Route path="/dashboard" element={<RequireAuth roles={['student']}><StudentLayout /></RequireAuth>}>
            <Route index element={<StudentDashboard />} />
            <Route path="courses" element={<MyCoursesPage />} />
            <Route path="learn/:courseId" element={<LearningPage />} />
            <Route path="payments" element={<PaymentHistoryPage />} />
            <Route path="support" element={<SupportPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>

          {/* Admin routes */}
          <Route path="/admin" element={<RequireAuth roles={['admin']}><AdminLayout /></RequireAuth>}>
            <Route index element={<AdminDashboard />} />
            <Route path="students" element={<AdminStudents />} />
            <Route path="courses" element={<AdminCourses />} />
            <Route path="mentors" element={<AdminMentors />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="content" element={<AdminContent />} />
            <Route path="problems" element={<AdminProblems />} />
            <Route path="reports" element={<AdminReports />} />
          </Route>

          {/* Mentor routes */}
          <Route path="/mentor" element={<RequireAuth roles={['mentor']}><MentorLayout /></RequireAuth>}>
            <Route index element={<MentorDashboard />} />
            <Route path="content" element={<MentorDashboard />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AuthProvider>
  );
}

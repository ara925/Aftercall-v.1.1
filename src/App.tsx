import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { OrganizationProvider } from './contexts/OrganizationContext';
import { MeetingProvider } from './contexts/MeetingContext';
import { TaskProvider } from './contexts/TaskContext';
import { NotificationProvider } from './contexts/NotificationContext';
import Layout from './components/Layout';
import LoadingSpinner from './components/LoadingSpinner';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import OnboardingPage from './pages/auth/OnboardingPage';

// Main Pages
import DashboardPage from './pages/DashboardPage';
import NotFoundPage from './pages/NotFoundPage';
import SettingsPage from './pages/SettingsPage';
import NotificationsPage from './pages/NotificationsPage';

// Meeting Pages
import MeetingListPage from './pages/meetings/MeetingListPage';
import NewMeetingPage from './pages/meetings/NewMeetingPage';
import MeetingDetailPage from './pages/meetings/MeetingDetailPage';
import EditMeetingPage from './pages/meetings/EditMeetingPage';

// Task Pages
import TaskListPage from './pages/tasks/TaskListPage';
import NewTaskPage from './pages/tasks/NewTaskPage';
import TaskDetailPage from './pages/tasks/TaskDetailPage';
import EditTaskPage from './pages/tasks/EditTaskPage';

// Chat Pages
import ChatPage from './pages/chat/ChatPage';

// Organization Pages
import OrganizationPage from './pages/organization/OrganizationPage';
import OrganizationSettingsPage from './pages/organization/OrganizationSettingsPage';
import InvitePage from './pages/organization/InvitePage';

// Admin Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import UserManagementPage from './pages/admin/UserManagementPage';
import AnalyticsPage from './pages/admin/AnalyticsPage';
import SystemSettingsPage from './pages/admin/SystemSettingsPage';
import AuditLogsPage from './pages/admin/AuditLogsPage';

// Protected Route Component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, profile } = useAuth();
  const location = useLocation();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" replace state={{ from: { pathname: location.pathname } }} />;
  }

  // If user is missing org, allow onboarding route, otherwise funnel to onboarding
  const onOnboarding = location.pathname === '/onboarding';
  console.log('ProtectedRoute check:', {
    pathname: location.pathname,
    onOnboarding,
    hasProfile: !!profile,
    hasOrgId: !!profile?.organization_id,
    profile
  });
  
  if ((!profile || !profile.organization_id) && !onOnboarding) {
    console.log('Redirecting to onboarding - missing profile or org_id');
    return <Navigate to="/onboarding" replace />;
  }
  
  return <>{children}</>;
}

// Public Route Component (redirect if authenticated)
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, profile } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }
  
  if (user) {
    // If signed in but not fully onboarded, push to onboarding; otherwise to dashboard
    return <Navigate to={profile && profile.organization_id ? "/dashboard" : "/onboarding"} replace />;
  }
  
  return <>{children}</>;
}

// Admin Route Component
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  // Check if user has admin role
  if (user.role !== 'admin' && user.role !== 'owner') {
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
}

// App Routes Component
function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={
        <PublicRoute>
          <LoginPage />
        </PublicRoute>
      } />
      
      <Route path="/signup" element={
        <PublicRoute>
          <SignupPage />
        </PublicRoute>
      } />
      
      <Route path="/forgot-password" element={
        <PublicRoute>
          <ForgotPasswordPage />
        </PublicRoute>
      } />
      
      <Route path="/reset-password" element={
        <PublicRoute>
          <ResetPasswordPage />
        </PublicRoute>
      } />
      
      <Route path="/onboarding" element={
        <ProtectedRoute>
          <OrganizationProvider>
            <OnboardingPage />
          </OrganizationProvider>
        </ProtectedRoute>
      } />
      
      {/* Protected Routes */}
      <Route path="/*" element={
        <ProtectedRoute>
          <OrganizationProvider>
            <MeetingProvider>
              <TaskProvider>
                <NotificationProvider>
                  <Layout>
                    <Routes>
                      {/* Dashboard */}
                      <Route path="dashboard" element={<DashboardPage />} />
                      
                      {/* Meetings */}
                      <Route path="meetings" element={<MeetingListPage />} />
                      <Route path="meetings/new" element={<NewMeetingPage />} />
                      <Route path="meetings/:id" element={<MeetingDetailPage />} />
                      <Route path="meetings/:id/edit" element={<EditMeetingPage />} />
                      
                      {/* Tasks */}
                      <Route path="tasks" element={<TaskListPage />} />
                      <Route path="tasks/new" element={<NewTaskPage />} />
                      <Route path="tasks/:id" element={<TaskDetailPage />} />
                      <Route path="tasks/:id/edit" element={<EditTaskPage />} />
                      
                      {/* Chat */}
                      <Route path="chat" element={<ChatPage />} />
                      
                      {/* Organization */}
                      <Route path="organization" element={<OrganizationPage />} />
                      <Route path="organization/settings" element={<OrganizationSettingsPage />} />
                      <Route path="organization/invite" element={<InvitePage />} />
                      
                      {/* Settings */}
                      <Route path="settings" element={<SettingsPage />} />
                      
                      {/* Notifications */}
                      <Route path="notifications" element={<NotificationsPage />} />
                      
                      {/* Admin Routes */}
                      <Route path="admin" element={
                        <AdminRoute>
                          <Routes>
                            <Route path="" element={<AdminDashboardPage />} />
                            <Route path="users" element={<UserManagementPage />} />
                            <Route path="analytics" element={<AnalyticsPage />} />
                            <Route path="settings" element={<SystemSettingsPage />} />
                            <Route path="audit" element={<AuditLogsPage />} />
                          </Routes>
                        </AdminRoute>
                      } />
                      
                      {/* Default redirect */}
                      <Route path="" element={<Navigate to="dashboard" replace />} />
                    </Routes>
                  </Layout>
                </NotificationProvider>
              </TaskProvider>
            </MeetingProvider>
          </OrganizationProvider>
        </ProtectedRoute>
      } />
      
      {/* 404 Page */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

// Main App Component
function App() {
  console.log('App component rendering...')
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50">
          <AppRoutes />
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;

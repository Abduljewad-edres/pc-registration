import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';
import { PublicLayout } from './layouts/PublicLayout.jsx';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.jsx';
import { AdminRegisterPCPage } from './pages/admin/AdminRegisterPCPage.jsx';
import { AllRegistrationsPage } from './pages/admin/AllRegistrationsPage.jsx';
import { AuditLogsPage } from './pages/admin/AuditLogsPage.jsx';
import { PendingRegistrationsPage } from './pages/admin/PendingRegistrationsPage.jsx';
import { ReportsPage } from './pages/admin/ReportsPage.jsx';
import { SearchPCPage } from './pages/admin/SearchPCPage.jsx';
import { UsersManagementPage } from './pages/admin/UsersManagementPage.jsx';

import { MyComputersPage } from './pages/owner/MyComputersPage.jsx';
import { OwnerDashboardPage } from './pages/owner/OwnerDashboardPage.jsx';
import { RegisterPCPage } from './pages/owner/RegisterPCPage.jsx';

import { AboutPage } from './pages/public/AboutPage.jsx';
import { HomePage } from './pages/public/HomePage.jsx';
import { LoginPage } from './pages/public/LoginPage.jsx';
import { RegisterAccountPage } from './pages/public/RegisterAccountPage.jsx';

import { CertificatePage } from './pages/shared/CertificatePage.jsx';
import { ProfilePage } from './pages/shared/ProfilePage.jsx';
import { RegistrationDetailsPage } from './pages/shared/RegistrationDetailsPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
          <Routes>
            {/* Public Pages */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterAccountPage />} />
            </Route>

            {/* PC Owner Portal */}
            <Route
              path="/owner"
              element={
                <ProtectedRoute allowedRoles={['owner', 'admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<OwnerDashboardPage />} />
              <Route path="register-pc" element={<RegisterPCPage />} />
              <Route path="my-computers" element={<MyComputersPage />} />
              <Route path="registrations/:id" element={<RegistrationDetailsPage />} />
              <Route path="registrations/:id/certificate" element={<CertificatePage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Administrator Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="search" element={<SearchPCPage />} />
              <Route path="pending" element={<PendingRegistrationsPage />} />
              <Route path="registrations" element={<AllRegistrationsPage />} />
              <Route path="registrations/:id" element={<RegistrationDetailsPage />} />
              <Route path="registrations/:id/certificate" element={<CertificatePage />} />
              <Route path="register-pc" element={<AdminRegisterPCPage />} />
              <Route path="users" element={<UsersManagementPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="audit-logs" element={<AuditLogsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

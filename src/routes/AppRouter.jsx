import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from '../components/common/ProtectedRoute'
import AppShell from '../components/layout/AppShell'
import { useAuth } from '../context/AuthContext'
import { ROLES, getDefaultPathForRole } from '../utils/roles'
import LoginPage from '../pages/auth/LoginPage'
import RegisterPage from '../pages/auth/RegisterPage'
import MfaPage from '../pages/auth/MfaPage'
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage'
import ForgotPasswordCodePage from '../pages/auth/ForgotPasswordCodePage'
import ResetPasswordPage from '../pages/auth/ResetPasswordPage'
import UserDashboard from '../pages/dashboard/UserDashboard'
import ResponderDashboard from '../pages/dashboard/ResponderDashboard'
import StaffDashboard from '../pages/dashboard/StaffDashboard'
import AdminDashboard from '../pages/dashboard/AdminDashboard'
import ReportsPage from '../pages/reports/ReportsPage'
import CreateReportPage from '../pages/reports/CreateReportPage'
import CaseTrackingPage from '../pages/cases/CaseTrackingPage'
import CaseManagementPage from '../pages/cases/CaseManagementPage'
import StaffCreateCasePage from '../pages/cases/StaffCreateCasePage'
import AdminCreateCasePage from '../pages/cases/AdminCreateCasePage'
import AdminUsersPage from '../pages/admin/AdminUsersPage'
import AdminAuditLogsPage from '../pages/admin/AdminAuditLogsPage'
import ProfilePage from '../pages/dashboard/ProfilePage'
import ForbiddenPage from '../pages/dashboard/ForbiddenPage'
import NotFoundPage from '../pages/dashboard/NotFoundPage'

function HomeRedirect() {
  const { user } = useAuth()
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return <Navigate to={getDefaultPathForRole(user.role)} replace />
}

function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/mfa" element={<MfaPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/forgot-password/code" element={<ForgotPasswordCodePage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/forbidden" element={<ForbiddenPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/profile" element={<ProfilePage />} />

          <Route element={<ProtectedRoute allowedRoles={[ROLES.USER]} />}>
            <Route path="/dashboard/user" element={<UserDashboard />} />
            <Route path="/reports/my" element={<ReportsPage ownOnly />} />
            <Route path="/reports/new" element={<CreateReportPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.RESPONDER, ROLES.STAFF, ROLES.ADMIN]} />}>
            <Route path="/dashboard/responder" element={<ResponderDashboard />} />
            <Route path="/reports/all" element={<ReportsPage />} />
            <Route path="/cases/manage" element={<CaseManagementPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.STAFF]} />}>
            <Route path="/dashboard/staff" element={<StaffDashboard />} />
            <Route path="/staff/cases/new" element={<StaffCreateCasePage />} />
            <Route path="/staff/cases/tracking" element={<CaseManagementPage />} />
            <Route path="/staff/history" element={<ReportsPage ownOnly />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="/dashboard/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
            <Route path="/cases/new" element={<AdminCreateCasePage />} />
            <Route path="/cases/history" element={<ReportsPage ownOnly />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.STAFF, ROLES.RESPONDER, ROLES.ADMIN]} />}>
            <Route path="/cases/tracking" element={<CaseTrackingPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default AppRouter

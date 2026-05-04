import { Navigate, Outlet, useLocation } from 'react-router-dom'
import Spinner from './Spinner'
import { useAuth } from '../../context/AuthContext'
import { hasAnyRole } from '../../utils/roles'

function ProtectedRoute({ allowedRoles = [] }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <Spinner text="Checking your session..." />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (!hasAnyRole(user.role, allowedRoles)) {
    return <Navigate to="/forbidden" replace />
  }

  return <Outlet />
}

export default ProtectedRoute

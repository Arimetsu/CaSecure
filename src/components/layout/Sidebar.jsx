import { NavLink } from 'react-router-dom'
import { ROLES } from '../../utils/roles'
import { useAuth } from '../../context/AuthContext'

const navConfig = {
  [ROLES.USER]: [
    { to: '/dashboard/user', label: 'Dashboard' },
    { to: '/reports/my', label: 'My Reports' },
    { to: '/reports/new', label: 'Create Report' },
  ],
  [ROLES.RESPONDER]: [
    { to: '/dashboard/responder', label: 'Dashboard' },
    { to: '/reports/all', label: 'All Reports' },
    { to: '/cases/tracking', label: 'Case Tracking' },
    { to: '/cases/manage', label: 'Case Management' },
  ],
  [ROLES.STAFF]: [
    { to: '/dashboard/staff', label: 'Dashboard' },
    { to: '/staff/cases/new', label: 'Create Case' },
    { to: '/cases/manage', label: 'Case Management' },
    { to: '/staff/history', label: 'My History' },
    { to: '/profile', label: 'My Profile' },
  ],
  [ROLES.ADMIN]: [
    { to: '/dashboard/admin', label: 'Dashboard' },
    { to: '/reports/all', label: 'All Reports' },
    { to: '/cases/new', label: 'Create Case' },
    { to: '/cases/manage', label: 'Case Management' },
    { to: '/cases/history', label: 'My History' },
    { to: '/admin/users', label: 'User Management' },
    { to: '/admin/audit-logs', label: 'Audit Logs' },
  ],
}

function Sidebar() {
  const { user } = useAuth()
  const links = navConfig[user?.role] || []

  return (
    <aside className="sidebar">
      {links.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          {item.label}
        </NavLink>
      ))}
    </aside>
  )
}

export default Sidebar

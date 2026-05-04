export const ROLES = {
  USER: 'ROLE_USER',
  STAFF: 'ROLE_STAFF',
  RESPONDER: 'ROLE_RESPONDER',
  ADMIN: 'ROLE_ADMIN',
}

export const ROLE_LABELS = {
  [ROLES.USER]: 'Normal User',
  [ROLES.STAFF]: 'Case Manager',
  [ROLES.RESPONDER]: 'Responder / Staff',
  [ROLES.ADMIN]: 'Administrator',
}

export function normalizeRole(role) {
  if (!role) return ROLES.USER
  const value = String(role).toUpperCase()
  if (value.includes('ADMIN')) return ROLES.ADMIN
  if (value.includes('RESPONDER') || value.includes('STAFF') || value.includes('CASE_MANAGER') || value.includes('INVESTIGATOR')) return ROLES.STAFF
  if (value.includes('REPORTER') || value.includes('VIEWER') || value.includes('USER')) return ROLES.USER
  return ROLES.USER
}

export function getDefaultPathForRole(role) {
  switch (normalizeRole(role)) {
    case ROLES.ADMIN:
      return '/dashboard/admin'
    case ROLES.STAFF:
      return '/dashboard/staff'
    default:
      return '/dashboard/user'
  }
}

export function hasAnyRole(userRole, allowedRoles = []) {
  const current = normalizeRole(userRole)
  return allowedRoles.length === 0 || allowedRoles.includes(current)
}

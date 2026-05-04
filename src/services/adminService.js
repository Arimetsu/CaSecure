import api from './api'

export async function getUsers(params = {}) {
  const { data } = await api.get('/v1/admin/users', { params })
  return data
}

export async function updateUserRole(id, roleName) {
  const { data } = await api.put(`/v1/admin/users/${id}/role`, null, { params: { roleName } })
  return data
}

export async function toggleUserStatus(id, isActive) {
  const { data } = await api.put(`/v1/admin/users/${id}/status`, null, { params: { isActive } })
  return data
}

export async function getAuditLogs(params = {}) {
  const { data } = await api.get('/v1/admin/audit-logs', { params })
  return data
}

export async function getAnalyticsSummary() {
  const { data } = await api.get('/v1/admin/analytics/summary')
  return data
}

export async function getAnalyticsChart() {
  const { data } = await api.get('/v1/admin/analytics/chart')
  return data
}

export async function createUser(payload) {
  const { data } = await api.post('/v1/admin/users', payload)
  return data
}

export async function updateUser(userId, payload) {
  const { data } = await api.put(`/v1/admin/users/${userId}`, payload)
  return data
}

export async function disableUser(userId) {
  const { data } = await api.patch(`/v1/admin/users/${userId}/disable`)
  return data
}

export async function getSecurityAlerts() {
  const { data } = await api.get('/v1/admin/security/alerts')
  return data
}

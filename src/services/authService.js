import api from './api'

export async function login(payload) {
  const { data } = await api.post('/auth/login', payload)
  return data
}

export async function register(payload) {
  const { data } = await api.post('/auth/register', payload)
  return data
}

export async function verifyMfa(payload) {
  const { data } = await api.post('/auth/mfa/verify', payload)
  return data
}

export async function enableMfa() {
  const { data } = await api.post('/auth/mfa/enable')
  return data
}

export async function disableMfa() {
  const { data } = await api.post('/auth/mfa/disable')
  return data
}

export async function getMe() {
  const { data } = await api.get('/auth/me')
  return data
}

export async function logout() {
  const { data } = await api.post('/auth/logout')
  return data
}

export async function requestPasswordResetCode(payload) {
  const { data } = await api.post('/auth/password/reset/request', payload)
  return data
}

export async function verifyPasswordResetCode(payload) {
  const { data } = await api.post('/auth/password/reset/verify-code', payload)
  return data
}

export async function confirmPasswordReset(payload) {
  const { data } = await api.post('/auth/password/reset/confirm', payload)
  return data
}

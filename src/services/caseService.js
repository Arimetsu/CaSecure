import api from './api'

export async function getCases(params = {}) {
  const { data } = await api.get('/cases', { params })
  return data
}

export async function getCaseDetails(caseId) {
  const { data } = await api.get(`/cases/${caseId}`)
  return data
}

export async function updateCase(caseId, payload) {
  const { data } = await api.put(`/cases/${caseId}`, payload)
  return data
}

export async function assignCase(caseId, payload) {
  const { data } = await api.put(`/cases/${caseId}/assign`, payload)
  return data
}

export async function overrideCaseStatus(caseId, payload) {
  const { data } = await api.post(`/cases/${caseId}/override`, payload)
  return data
}

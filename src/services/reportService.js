import api from './api'

export async function getMyReports() {
  const { data } = await api.get('/reports/me')
  return data
}

export async function getAllReports(params = {}) {
  const { data } = await api.get('/reports', { params })
  return data
}

export async function createReport(payload) {
  const hasFile = payload?.file instanceof File

  if (hasFile) {
    const formData = new FormData()
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value)
      }
    })

    // Let the browser/Axios set the correct multipart boundary.
    const { data } = await api.post('/reports', formData)

    return data
  }

  const { data } = await api.post('/reports', payload)
  return data
}

export async function updateReportStatus(reportId, payload) {
  const { data } = await api.put(`/reports/${reportId}`, payload)
  return data
}

export async function addCaseRemark(reportId, payload) {
  const { data } = await api.post(`/reports/${reportId}/remarks`, payload)
  return data
}

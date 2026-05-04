import api from './api'

export async function getAttachmentBlob(attachmentId, download = false) {
  const { data, headers } = await api.get(`/attachments/${attachmentId}`, {
    params: download ? { download: true } : undefined,
    responseType: 'blob',
  })

  return {
    blob: data,
    contentType: headers?.['content-type'] || 'application/octet-stream',
    disposition: headers?.['content-disposition'] || '',
  }
}

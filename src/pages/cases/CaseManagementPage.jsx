import { useEffect, useMemo, useState } from 'react'
import { jsPDF } from 'jspdf'
import PageTransition from '../../components/common/PageTransition'
import Modal from '../../components/common/Modal'
import CaseUpdateForm from '../../components/forms/CaseUpdateForm'
import SkeletonTable from '../../components/common/SkeletonTable'
import { formatApiError } from '../../services/api'
import { getCaseDetails, getCases, updateCase, overrideCaseStatus } from '../../services/caseService'
import { getAttachmentBlob } from '../../services/attachmentService'
import { useAuth } from '../../context/AuthContext'
import { ROLES, normalizeRole } from '../../utils/roles'

const PAGE_SIZE = 10

function formatDate(value) {
  if (!value) return 'N/A'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString()
}

function normalizeStatus(value) {
  const raw = String(value || '').toUpperCase()
  if (raw === 'UNDER_REVIEW' || raw === 'INVESTIGATING') {
    return 'IN_PROGRESS'
  }
  return raw
}

function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes)) return 'Unknown size'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(kb >= 10 ? 0 : 1)} KB`
  return `${(kb / 1024).toFixed(1)} MB`
}

function CaseManagementPage() {
  const { user } = useAuth()
  const canSeeClosed = normalizeRole(user?.role) === ROLES.ADMIN

  const [cases, setCases] = useState([])
  const [activeCase, setActiveCase] = useState(null)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [currentPage, setCurrentPage] = useState(1)
  const [attachmentOpen, setAttachmentOpen] = useState(false)
  const [attachmentLoading, setAttachmentLoading] = useState(false)
  const [attachmentError, setAttachmentError] = useState('')
  const [attachmentPreview, setAttachmentPreview] = useState(null)

  const [overrideOpen, setOverrideOpen] = useState(false)
  const [overrideData, setOverrideData] = useState({ newStatus: '', reason: '' })
  const [overrideLoading, setOverrideLoading] = useState(false)

  const statusOptions = useMemo(() => {
    const base = ['ALL', 'PENDING', 'IN_PROGRESS', 'RESOLVED']
    return canSeeClosed ? [...base, 'CLOSED'] : base
  }, [canSeeClosed])

  const loadCases = async () => {
    setLoading(true)
    setError('')
    try {
      const result = await getCases()
      setCases(Array.isArray(result) ? result : (result?.items || []))
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCases()
  }, [])

  useEffect(() => {
    setCurrentPage(1)
  }, [search, filterStatus])

  useEffect(() => () => {
    if (attachmentPreview?.url) {
      URL.revokeObjectURL(attachmentPreview.url)
    }
  }, [attachmentPreview])

  const filteredCases = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return cases.filter((item) => {
      const rawStatus = normalizeStatus(item.caseStatus || item.status)
      if (!canSeeClosed && rawStatus === 'CLOSED') {
        return false
      }

      const statusMatch = filterStatus === 'ALL' || rawStatus === filterStatus
      const searchable = [
        item.caseNumber,
        item.title,
        item.description,
        item.priority,
        item.reporter?.username,
        item.id,
        rawStatus,
        item.latestRemark,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return statusMatch && (!normalizedSearch || searchable.includes(normalizedSearch))
    })
  }, [cases, search, filterStatus, canSeeClosed])

  const totalPages = Math.max(1, Math.ceil(filteredCases.length / PAGE_SIZE))
  const paginatedCases = filteredCases.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const summary = useMemo(() => {
    const total = filteredCases.length
    const pending = filteredCases.filter((item) => {
      const status = normalizeStatus(item.caseStatus || item.status)
      return status === 'PENDING' || status === 'IN_PROGRESS'
    }).length
    const resolved = filteredCases.filter((item) => normalizeStatus(item.caseStatus || item.status) === 'RESOLVED').length
    return { total, pending, resolved }
  }, [filteredCases])

  const downloadPdf = () => {
    const doc = new jsPDF('landscape', 'pt', 'a4')
    const pageWidth = doc.internal.pageSize.getWidth()
    const margin = 36

    const safeLines = (value, maxLen) => {
      const text = String(value || '')
      const lines = []
      for (let index = 0; index < text.length; index += maxLen) {
        lines.push(text.slice(index, index + maxLen))
      }
      return lines.length ? lines : ['']
    }

    const writeLine = (text, x, y, options = {}) => {
      doc.text(String(text), x, y, options)
    }

    let y = 36
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(20)
    doc.setTextColor(15, 23, 42)
    writeLine('CaSecure Case Management Report', margin, y)

    y += 20
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(11)
    doc.setTextColor(100, 116, 139)
    writeLine(`Generated: ${new Date().toLocaleString()}`, margin, y)

    y += 22
    doc.setFontSize(12)
    doc.setTextColor(15, 23, 42)
    writeLine(`Search: ${search || 'All'}`, margin, y)
    writeLine(`Status: ${filterStatus === 'ALL' ? 'All Statuses' : filterStatus.replaceAll('_', ' ')}`, margin + 220, y)

    y += 28
    doc.setFont('helvetica', 'bold')
    writeLine(`Total Cases: ${summary.total}`, margin, y)
    writeLine(`Pending: ${summary.pending}`, margin + 140, y)
    writeLine(`Resolved: ${summary.resolved}`, margin + 250, y)

    y += 28
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    writeLine('Filtered Cases', margin, y)
    y += 14

    doc.setFont('helvetica', 'normal')
    filteredCases.forEach((item, index) => {
      if (y > 500) {
        doc.addPage()
        y = 36
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(12)
        writeLine('Filtered Cases (continued)', margin, y)
        y += 18
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(10)
      }

      const caseNumber = item.caseNumber || item.id || 'N/A'
      const status = normalizeStatus(item.caseStatus || item.status) || 'UNKNOWN'
      const title = item.title || 'Untitled Case'
      const priority = item.priority || 'MEDIUM'
      const updatedAt = formatDate(item.updatedAt)

      writeLine(`${index + 1}. ${caseNumber}`, margin, y)
      y += 13
      safeLines(`Title: ${title}`, 520).forEach((line) => {
        writeLine(line, margin + 14, y)
        y += 12
      })
      writeLine(`Priority: ${priority} | Status: ${status} | Updated: ${updatedAt}`, margin + 14, y)
      y += 16
    })

    doc.save('casecure-case-management.pdf')
  }

  const openCaseDetails = async (item) => {
    setError('')
    setOpen(true)
    setDetailLoading(true)
    setActiveCase(item)
    try {
      const detail = await getCaseDetails(item.id)
      setActiveCase(detail)
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setDetailLoading(false)
    }
  }

  const closeAttachmentPreview = () => {
    if (attachmentPreview?.url) {
      URL.revokeObjectURL(attachmentPreview.url)
    }
    setAttachmentPreview(null)
    setAttachmentOpen(false)
    setAttachmentError('')
    setAttachmentLoading(false)
  }

  const openAttachmentPreview = async (attachment) => {
    setAttachmentError('')
    setAttachmentLoading(true)
    setAttachmentOpen(true)
    try {
      const { blob, contentType } = await getAttachmentBlob(attachment.id)
      const url = URL.createObjectURL(blob)
      if (attachmentPreview?.url) {
        URL.revokeObjectURL(attachmentPreview.url)
      }
      setAttachmentPreview({
        ...attachment,
        url,
        contentType,
      })
    } catch (err) {
      setAttachmentError(formatApiError(err))
    } finally {
      setAttachmentLoading(false)
    }
  }

  const downloadAttachment = async (attachment) => {
    try {
      const { blob } = await getAttachmentBlob(attachment.id, true)
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = attachment.fileName || 'attachment'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setAttachmentError(formatApiError(err))
    }
  }

  const submitUpdate = async (payload) => {
    if (!activeCase?.id) return

    setSaving(true)
    setError('')
    try {
      const nextPayload = {
        status: payload.status,
        remarks: payload.remarks,
      }
      await updateCase(activeCase.id, nextPayload)
      setOpen(false)
      setActiveCase(null)
      await loadCases()
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setSaving(false)
    }
  }

  const submitOverride = async (e) => {
    e.preventDefault()
    if (!activeCase?.id) return
    setOverrideLoading(true)
    setError('')
    try {
      await overrideCaseStatus(activeCase.id, overrideData)
      setOverrideOpen(false)
      setOpen(false)
      setActiveCase(null)
      await loadCases()
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setOverrideLoading(false)
    }
  }

  return (
    <PageTransition>
      <section className="panel">
        <div className="panel-heading panel-heading--stacked">
          <div>
            <span className="section-label">Case Management</span>
            <h3>Manage Cases</h3>
            <p className="muted-text">Review every case, assign ownership, and update status from one place.</p>
          </div>

          <div className="tracking-toolbar" style={{ maxWidth: '760px' }}>
            <input
              type="text"
              placeholder="Search case number, title, reporter, or description"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <select value={filterStatus} onChange={(event) => setFilterStatus(event.target.value)}>
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status === 'ALL' ? 'All Statuses' : status.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="ghost-button"
              onClick={() => {
                setSearch('')
                setFilterStatus('ALL')
              }}
            >
              Reset
            </button>
            <button type="button" className="primary-button toolbar-download-button" onClick={downloadPdf}>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path
                  d="M12 3v10m0 0 4-4m-4 4-4-4M5 15v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        {loading ? <SkeletonTable rows={5} /> : null}
        {error ? <p className="error-text">{error}</p> : null}

        {!loading && !error ? (
          <div>
            <div className="table-shell">
              <div className="table-head case-management-head">
                <span>Case</span>
                <span>Title</span>
                <span>Priority</span>
                <span>Status</span>
                <span>Updated</span>
                <span>Actions</span>
              </div>
              {paginatedCases.map((item) => (
                <div className="table-row case-management-row" key={item.id}>
                  <span>{item.caseNumber || item.id}</span>
                  <span>{item.title || 'Untitled Case'}</span>
                  <span>{item.priority || 'MEDIUM'}</span>
                  <span>
                    <span className={`status-badge ${(normalizeStatus(item.caseStatus || item.status)).toLowerCase()}`}>
                      {normalizeStatus(item.caseStatus || item.status) || 'UNKNOWN'}
                    </span>
                  </span>
                  <span>{formatDate(item.updatedAt)}</span>
                  <span className="table-actions" style={{ display: 'inline-flex', gap: '0.5rem', flexDirection: 'row', whiteSpace: 'nowrap' }}>
                    <button type="button" className="ghost-button" onClick={() => openCaseDetails(item)}>
                      View
                    </button>
                    <button
                      type="button"
                      className="ghost-button"
                      onClick={() => openCaseDetails(item)}
                    >
                      Update
                    </button>
                  </span>
                </div>
              ))}
            </div>

            {!filteredCases.length ? (
              <p className="muted-text" style={{ textAlign: 'center', marginTop: '1rem' }}>
                No cases match your search or filter.
              </p>
            ) : null}

            {filteredCases.length ? (
              <div className="pagination-bar">
                <span className="muted-text">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}-{Math.min(currentPage * PAGE_SIZE, filteredCases.length)} of {filteredCases.length}
                </span>
                <div className="pagination-controls">
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={currentPage === 1}
                  >
                    Prev
                  </button>
                  <span className="muted-text">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <Modal
        title={activeCase ? `Case ${activeCase.caseNumber || activeCase.id}` : 'Case Details'}
        open={open}
        onClose={() => {
          setOpen(false)
          setActiveCase(null)
        }}
        className="modal-card--detail"
      >
        {detailLoading ? <p className="muted-text">Loading case details...</p> : null}
        {activeCase && !detailLoading ? (
          <div className="case-detail-shell">
            <div className="case-detail-grid case-detail-grid--wide">
              <section className="case-detail-card case-detail-card--main">
                <span className="section-label">Problem</span>
                <h4>{activeCase.title || 'Untitled Case'}</h4>
                <p className="muted-text">{activeCase.description || 'No description provided.'}</p>

                <div className="case-detail-metrics">
                  <article>
                    <span>Status</span>
                    <strong>{normalizeStatus(activeCase.caseStatus || activeCase.status) || 'UNKNOWN'}</strong>
                  </article>
                  <article>
                    <span>Priority</span>
                    <strong>{activeCase.priority || 'MEDIUM'}</strong>
                  </article>
                  <article>
                    <span>Updated</span>
                    <strong>{formatDate(activeCase.updatedAt)}</strong>
                  </article>
                  <article>
                    <span>Reporter</span>
                    <strong>{activeCase.reporter?.username || 'Unknown'}</strong>
                  </article>
                </div>
              </section>

              <aside className="case-detail-card case-detail-card--side">
                <div className="case-detail-block">
                  <span className="section-label">Latest Remarks</span>
                  <p>{activeCase.latestRemark || 'No remarks yet.'}</p>
                </div>

                <div className="case-detail-block">
                  <span className="section-label">Attachments</span>
                  {Array.isArray(activeCase.attachments) && activeCase.attachments.length ? (
                    <ul className="attachment-list">
                      {activeCase.attachments.map((attachment) => (
                        <li key={attachment.id} className="attachment-list__item">
                          <div>
                            <strong>{attachment.fileName}</strong>
                            <p className="muted-text">
                              {attachment.fileType || 'File'} • {formatFileSize(attachment.fileSize)}
                            </p>
                          </div>
                          <div className="attachment-actions">
                            <button
                              type="button"
                              className="ghost-button"
                              onClick={() => openAttachmentPreview(attachment)}
                            >
                              Preview
                            </button>
                            <button
                              type="button"
                              className="ghost-button"
                              onClick={() => downloadAttachment(attachment)}
                            >
                              Download
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted-text">No attachments uploaded.</p>
                  )}
                </div>
              </aside>
            </div>

            {(() => {
              const currentStatus = normalizeStatus(activeCase.caseStatus || activeCase.status);
              const isLocked = currentStatus === 'RESOLVED' || currentStatus === 'CLOSED';
              if (!isLocked) {
                return (
                  <CaseUpdateForm
                    key={activeCase.id}
                    onSubmit={submitUpdate}
                    onCancel={() => {
                      setOpen(false)
                      setActiveCase(null)
                    }}
                    loading={saving}
                    initialStatus={currentStatus || 'PENDING'}
                  />
                );
              }
              if (isLocked && canSeeClosed) {
                return (
                  <div className="case-detail-block" style={{ marginTop: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                    <p className="muted-text">This case is locked ({currentStatus}).</p>
                    <button 
                      type="button" 
                      className="primary-button" 
                      onClick={() => setOverrideOpen(true)}
                      style={{ marginTop: '0.5rem' }}
                    >
                      Override Status
                    </button>
                  </div>
                );
              }
              return (
                <div className="case-detail-block" style={{ marginTop: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                  <p className="muted-text">This case is {currentStatus} and cannot be edited further.</p>
                </div>
              );
            })()}
          </div>
        ) : null}
      </Modal>

      <Modal
        title={attachmentPreview ? attachmentPreview.fileName : 'Attachment Preview'}
        open={attachmentOpen}
        onClose={closeAttachmentPreview}
        className="modal-card--preview"
      >
        {attachmentLoading ? <p className="muted-text">Loading attachment...</p> : null}
        {attachmentError ? <p className="error-text">{attachmentError}</p> : null}
        {attachmentPreview && !attachmentLoading && !attachmentError ? (
          <div className="attachment-preview">
            <div className="attachment-preview__meta">
              <span className="section-label">Attachment</span>
              <h4>{attachmentPreview.fileName}</h4>
              <p className="muted-text">
                {attachmentPreview.fileType || 'File'} • {formatFileSize(attachmentPreview.fileSize)}
              </p>
            </div>

            <div className="attachment-preview__frame">
              {attachmentPreview.contentType?.startsWith('image/') ? (
                <img src={attachmentPreview.url} alt={attachmentPreview.fileName} />
              ) : attachmentPreview.contentType?.includes('pdf') ? (
                <iframe title={attachmentPreview.fileName} src={attachmentPreview.url} />
              ) : (
                <div className="attachment-preview__fallback">
                  <p className="muted-text">Preview is not available for this file type.</p>
                </div>
              )}
            </div>

            <div className="confirm-dialog__actions">
              <button
                type="button"
                className="ghost-button"
                onClick={() => downloadAttachment(attachmentPreview)}
              >
                Download
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => window.open(attachmentPreview.url, '_blank', 'noopener,noreferrer')}
              >
                Open in New Tab
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal title="Override Case Status" open={overrideOpen} onClose={() => setOverrideOpen(false)}>
        <form onSubmit={submitOverride} className="form-card">
          <div className="form-group">
            <label>New Status</label>
            <select 
              value={overrideData.newStatus} 
              onChange={(e) => setOverrideData({ ...overrideData, newStatus: e.target.value })}
              required
            >
              <option value="">Select Status</option>
              <option value="PENDING">PENDING</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          </div>
          <div className="form-group">
            <label>Reason</label>
            <textarea 
              value={overrideData.reason}
              onChange={(e) => setOverrideData({ ...overrideData, reason: e.target.value })}
              required
              rows={4}
              placeholder="Reason for overriding the status"
            />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" className="ghost-button" onClick={() => setOverrideOpen(false)} disabled={overrideLoading}>
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={overrideLoading}>
              {overrideLoading ? 'Saving...' : 'Confirm Override'}
            </button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  )
}

export default CaseManagementPage

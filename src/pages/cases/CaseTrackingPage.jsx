import { useEffect, useMemo, useState } from 'react'
import PageTransition from '../../components/common/PageTransition'
import SkeletonTable from '../../components/common/SkeletonTable'
import Modal from '../../components/common/Modal'
import { getCaseDetails, getCases, updateCase, overrideCaseStatus } from '../../services/caseService'
import { formatApiError } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { ROLES, normalizeRole } from '../../utils/roles'

function formatDate(value) {
  if (!value) return 'N/A'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString()
}

function CaseDetailsModal({ open, onClose, selectedCase, onRefreshCase, onUpdateStatus, updating, onOverrideStatus }) {
  const { user } = useAuth()
  const currentRole = normalizeRole(user?.role)
  const isAdmin = currentRole === ROLES.ADMIN
  const canUpdate = currentRole === ROLES.STAFF || isAdmin
  const [draftStatus, setDraftStatus] = useState(selectedCase?.caseStatus || selectedCase?.status || 'PENDING')
  const [overrideOpen, setOverrideOpen] = useState(false)
  const [overrideData, setOverrideData] = useState({ newStatus: '', reason: '' })

  const currentStatus = selectedCase?.caseStatus || selectedCase?.status || 'PENDING'
  const isLocked = currentStatus === 'RESOLVED' || currentStatus === 'CLOSED'

  useEffect(() => {
    setDraftStatus(selectedCase?.caseStatus || selectedCase?.status || 'PENDING')
  }, [selectedCase])

  const updates = Array.isArray(selectedCase?.updates) ? selectedCase.updates : []

  return (
    <Modal
      title={selectedCase ? `${selectedCase.caseNumber || selectedCase.id} Details` : 'Case Details'}
      open={open}
      onClose={onClose}
    >
      {selectedCase ? (
        <div className="case-details-modal">
          <div className="case-summary-grid">
            <article>
              <span>Case No.</span>
              <strong>{selectedCase.caseNumber || selectedCase.id}</strong>
            </article>
            <article>
              <span>Status</span>
              <strong className={`status-badge ${(selectedCase.caseStatus || selectedCase.status || '').toLowerCase()}`}>
                {selectedCase.caseStatus || selectedCase.status || 'UNKNOWN'}
              </strong>
            </article>
            <article>
              <span>Priority</span>
              <strong>{selectedCase.priority || 'MEDIUM'}</strong>
            </article>
            <article>
              <span>Created</span>
              <strong>{formatDate(selectedCase.createdAt)}</strong>
            </article>
          </div>

          <div className="case-detail-block">
            <h4>Problem Description</h4>
            <p>{selectedCase.description || 'No description provided.'}</p>
          </div>

          <div className="case-detail-grid">
            <article>
              <span>Reporter</span>
              <strong>{selectedCase.reporter?.username || 'Anonymous'}</strong>
            </article>
            <article>
              <span>Assigned To</span>
              <strong>{selectedCase.assignedTo?.username || 'Unassigned'}</strong>
            </article>
            <article>
              <span>Updated</span>
              <strong>{formatDate(selectedCase.updatedAt)}</strong>
            </article>
            <article>
              <span>Report ID</span>
              <strong>{selectedCase.reportId || 'N/A'}</strong>
            </article>
          </div>

          {updates.length ? (
            <div className="case-detail-block">
              <h4>Case Timeline</h4>
              <div className="case-timeline">
                {updates.map((update) => (
                  <div key={update.id || `${update.createdAt}-${update.caseStatus}`} className="case-timeline-item">
                    <div>
                      <strong>{update.caseStatus || 'UPDATE'}</strong>
                      <span>{formatDate(update.createdAt)}</span>
                    </div>
                    <p>{update.remarks || update.actionTaken || 'No notes provided.'}</p>
                    <small>Updated by {update.updatedBy?.username || 'System'}</small>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {canUpdate && !isLocked ? (
            <div className="case-update-panel">
              <h4>Update Case</h4>
              <div className="case-update-row">
                <select value={draftStatus} onChange={(event) => setDraftStatus(event.target.value)}>
                  <option value="PENDING">Pending</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
                <button
                  type="button"
                  className="primary-button"
                  disabled={updating}
                  onClick={() => onUpdateStatus(selectedCase.id, draftStatus)}
                >
                  {updating ? 'Updating...' : 'Save Status'}
                </button>
              </div>
            </div>
          ) : null}

          {isLocked && canUpdate ? (
            <div className="case-update-panel" style={{ marginTop: '1rem' }}>
              <h4>Update Case</h4>
              {isAdmin ? (
                <>
                  <p className="muted-text">This case is locked ({currentStatus}).</p>
                  <button type="button" className="primary-button" onClick={() => setOverrideOpen(true)} style={{ marginTop: '0.5rem' }}>
                    Override Status
                  </button>
                </>
              ) : (
                <p className="muted-text">This case is {currentStatus} and cannot be edited further.</p>
              )}
            </div>
          ) : null}

          <div className="case-detail-actions">
            <button type="button" className="ghost-button" onClick={() => onRefreshCase(selectedCase.id)}>
              Refresh
            </button>
          </div>
        </div>
      ) : null}

      <Modal title="Override Case Status" open={overrideOpen} onClose={() => setOverrideOpen(false)}>
        <div className="form-card">
          <div className="form-group">
            <label>New Status</label>
            <select 
              value={overrideData.newStatus} 
              onChange={(e) => setOverrideData({ ...overrideData, newStatus: e.target.value })}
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
              rows={4}
            />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" className="ghost-button" onClick={() => setOverrideOpen(false)} disabled={updating}>
              Cancel
            </button>
            <button 
              type="button" 
              className="primary-button" 
              disabled={updating || !overrideData.newStatus || !overrideData.reason}
              onClick={async () => {
                await onOverrideStatus(selectedCase.id, overrideData);
                setOverrideOpen(false);
              }}
            >
              {updating ? 'Saving...' : 'Confirm Override'}
            </button>
          </div>
        </div>
      </Modal>
    </Modal>
  )
}

function CaseTrackingPage() {
  const { user } = useAuth()
  const canSeeClosed = normalizeRole(user?.role) === ROLES.ADMIN
  
  const statusOptions = useMemo(() => {
    const base = ['ALL', 'PENDING', 'IN_PROGRESS', 'RESOLVED']
    return canSeeClosed ? [...base, 'CLOSED'] : base
  }, [canSeeClosed])

  const [cases, setCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('ALL')
  const [selectedCase, setSelectedCase] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [updating, setUpdating] = useState(false)

  const load = async () => {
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
    load()
  }, [])

  const openCase = async (item) => {
    setSelectedCase(item)
    setIsModalOpen(true)
    setDetailsLoading(true)
    try {
      const details = await getCaseDetails(item.id)
      setSelectedCase((prev) => ({ ...prev, ...details }))
    } catch {
      // Keep the summary payload if the detail fetch fails.
    } finally {
      setDetailsLoading(false)
    }
  }

  const refreshSelectedCase = async (caseId) => {
    setDetailsLoading(true)
    try {
      const details = await getCaseDetails(caseId)
      setSelectedCase((prev) => ({ ...prev, ...details }))
      setCases((prev) => prev.map((item) => (item.id === caseId ? { ...item, ...details } : item)))
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setDetailsLoading(false)
    }
  }

  const handleUpdateStatus = async (id, status) => {
    setUpdating(true)
    try {
      const updated = await updateCase(id, { status })
      setSelectedCase((prev) => ({ ...prev, ...updated }))
      setCases((prev) => prev.map((item) => (item.id === id ? { ...item, ...updated } : item)))
    } catch (err) {
      alert('Failed to update status: ' + formatApiError(err))
    } finally {
      setUpdating(false)
    }
  }

  const handleOverrideStatus = async (id, payload) => {
    setUpdating(true)
    try {
      const updated = await overrideCaseStatus(id, payload)
      setSelectedCase(null)
      setIsModalOpen(false)
      await load()
    } catch (err) {
      alert('Failed to override status: ' + formatApiError(err))
    } finally {
      setUpdating(false)
    }
  }

  const filteredCases = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return cases.filter((item) => {
      const rawStatus = (item.caseStatus || item.status || '').toUpperCase()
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
        item.assignedTo?.username,
        item.id,
        rawStatus,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      const searchMatch = !normalizedSearch || searchable.includes(normalizedSearch)
      return statusMatch && searchMatch
    })
  }, [cases, search, filterStatus, canSeeClosed])

  return (
    <PageTransition>
      <section className="panel">
        <div className="panel-heading panel-heading--stacked">
          <div>
            <span className="section-label">Case Tracking</span>
            <h3>All Cases</h3>
            <p className="muted-text">Search, filter, and inspect every case in the system.</p>
          </div>

          <div className="tracking-toolbar">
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
            <button type="button" className="ghost-button" onClick={() => { setSearch(''); setFilterStatus('ALL') }}>
              Reset
            </button>
          </div>
        </div>

        {loading ? <SkeletonTable rows={6} /> : null}
        {error ? <p className="error-text">{error}</p> : null}

        {!loading && !error ? (
          <div>
            <div className="table-shell">
              <div className="table-head case-tracking-head">
                <span>Case No.</span>
                <span>Title</span>
                <span>Priority</span>
                <span>Status</span>
                <span>Updated</span>
              </div>
              {filteredCases.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="table-row table-row-button case-tracking-row"
                  onClick={() => openCase(item)}
                >
                  <span>{item.caseNumber || item.id.substring(0, 8)}</span>
                  <span>{item.title || 'Untitled Case'}</span>
                  <span>{item.priority || 'MEDIUM'}</span>
                  <span>
                    <span className={`status-badge ${(item.status || item.caseStatus || '').toLowerCase()}`}>
                      {item.status || item.caseStatus || 'UNKNOWN'}
                    </span>
                  </span>
                  <span>{formatDate(item.updatedAt)}</span>
                </button>
              ))}
            </div>
            {!filteredCases.length ? (
              <p className="muted-text" style={{ textAlign: 'center', marginTop: '2rem' }}>
                No cases match your search or filter.
              </p>
            ) : null}
          </div>
        ) : null}

        <CaseDetailsModal
          open={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          selectedCase={selectedCase}
          onRefreshCase={refreshSelectedCase}
          onUpdateStatus={handleUpdateStatus}
          onOverrideStatus={handleOverrideStatus}
          updating={updating || detailsLoading}
        />
      </section>
    </PageTransition>
  )
}

export default CaseTrackingPage

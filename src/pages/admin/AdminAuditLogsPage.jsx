import { useEffect, useState, useCallback } from 'react'
import PageTransition from '../../components/common/PageTransition'
import SkeletonTable from '../../components/common/SkeletonTable'
import { getAuditLogs } from '../../services/adminService'
import { formatApiError } from '../../services/api'

const PAGE_SIZE = 10

function formatDateTime(value) {
  if (!value) {
    return '-'
  }

  return new Date(value).toLocaleString()
}

function escapeCsvCell(value) {
  const text = value == null ? '' : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

function normalizeAuditLogResponse(data) {
  if (data && data.content) {
    return {
      items: data.content,
      totalPages: data.totalPages || 1,
    }
  }

  const items = Array.isArray(data) ? data : (data?.items || [])
  const totalPages = data?.totalPages || Math.ceil((data?.total || data?.items?.length || items.length || 0) / PAGE_SIZE) || 1

  return { items, totalPages }
}

function AdminAuditLogsPage() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [exporting, setExporting] = useState(false)
  
  // Pagination & Filters
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getAuditLogs({ 
        page, 
        size: PAGE_SIZE, 
        searchTerm: searchTerm || undefined, 
        startDate: startDate || undefined, 
        endDate: endDate || undefined 
      })

      const normalized = normalizeAuditLogResponse(data)
      setLogs(normalized.items)
      setTotalPages(normalized.totalPages)
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setLoading(false)
    }
  }, [page, searchTerm, startDate, endDate])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const handleSearch = (e) => {
    e.preventDefault()
    if (page === 0) {
      setRefreshKey((value) => value + 1)
      return
    }

    setPage(0)
  }

  const handleReset = () => {
    setSearchTerm('')
    setStartDate('')
    setEndDate('')
    setPage(0)
    setRefreshKey((value) => value + 1)
  }

  const handleDownloadCsv = async () => {
    setExporting(true)
    setError('')
    try {
      const data = await getAuditLogs({
        page: 0,
        size: 1000,
        searchTerm: searchTerm || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      })

      const normalized = normalizeAuditLogResponse(data)
      const rows = [
        ['Time', 'Resource Name', 'Type', 'Action', 'Performed By', 'Parameters'],
        ...normalized.items.map((log) => [
          formatDateTime(log.createdAt),
          log.resourceName || '-',
          log.type || '-',
          log.action || '-',
          log.performedBy || '-',
          log.parameters || '-',
        ]),
      ]

      const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'audit-logs.csv'
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setExporting(false)
    }
  }

  return (
    <PageTransition>
      <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="panel-heading compact" style={{ justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div>
            <h3>Audit Logs</h3>
            <span className="section-label">Monitor system events and user actions</span>
          </div>
          <button 
            type="button" 
            className="secondary-button" 
            onClick={handleDownloadCsv} 
            disabled={exporting || loading}
            style={{ padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'white', cursor: 'pointer' }}
          >
            {exporting ? 'Preparing CSV...' : 'Download CSV'}
          </button>
        </div>

        {/* Filters Bar */}
        <form onSubmit={handleSearch} className="filters-bar" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input 
            type="datetime-local" 
            value={startDate}
            onChange={(e) => { setStartDate(e.target.value); setPage(0); }}
            className="form-control"
            style={{ width: '180px' }}
            placeholder="Start Date"
          />
          
          <span style={{ color: '#64748b' }}>to</span>
          
          <input 
            type="datetime-local" 
            value={endDate}
            onChange={(e) => { setEndDate(e.target.value); setPage(0); }}
            className="form-control"
            style={{ width: '180px' }}
            placeholder="End Date"
          />

          <input 
            type="text" 
            placeholder="Search..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="form-control"
            style={{ flex: 1, minWidth: '150px', maxWidth: '300px' }}
          />

          <button type="submit" className="secondary-button" style={{ padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'white', cursor: 'pointer' }}>Search</button>
          
          <button type="button" className="secondary-button" onClick={handleReset} style={{ padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: 'white', cursor: 'pointer' }}>Reset</button>
        </form>

        {loading ? <SkeletonTable rows={10} columns={6} /> : null}
        {error ? <p className="error-text">{error}</p> : null}

        {!loading && !error && (
          <div className="table-shell" style={{ overflow: 'hidden' }}>
            <div className="table-head" style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr 1.5fr 1.5fr 3fr', gap: '0.5rem' }}>
              <span>Time</span>
              <span>Resource</span>
              <span>Type</span>
              <span>Action</span>
              <span>User</span>
              <span>Details</span>
            </div>
            {logs.length > 0 ? logs.map((log) => (
              <div className="table-row" key={log.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr 1.5fr 1.5fr 3fr', gap: '0.5rem', fontSize: '0.875rem', alignItems: 'start', padding: '0.75rem 0' }}>
                <span className="text-muted" style={{ fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{formatDateTime(log.createdAt)}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.resourceName || '-'}>{log.resourceName || '-'}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.type || '-'}>{log.type || '-'}</span>
                <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.action || '-'}>{log.action || '-'}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.performedBy || '-'}>{log.performedBy || '-'}</span>
                <span style={{ color: '#64748b', wordBreak: 'break-word', lineHeight: '1.4' }} title={log.parameters || '-'}>{log.parameters || '-'}</span>
              </div>
            )) : (
              <div className="table-empty">No audit logs found</div>
            )}
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="pagination" style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1rem', padding: '1rem 0' }}>
                <button 
                  className="btn btn-outline btn-sm" 
                  disabled={page === 0} 
                  onClick={() => setPage(p => Math.max(0, p - 1))}
                >
                  Previous
                </button>
                <span style={{ padding: '0.25rem 0.5rem' }}>Page {page + 1} of {totalPages}</span>
                <button 
                  className="btn btn-outline btn-sm" 
                  disabled={page >= totalPages - 1} 
                  onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

      </section>
    </PageTransition>
  )
}

export default AdminAuditLogsPage

import { useEffect, useState } from 'react'
import PageTransition from '../../components/common/PageTransition'
import SkeletonTable from '../../components/common/SkeletonTable'
import { formatApiError } from '../../services/api'
import { getAllReports, getMyReports } from '../../services/reportService'
import { useAuth } from '../../context/AuthContext'
import { ROLES } from '../../utils/roles'

function ReportsPage({ ownOnly = false }) {
  const { user } = useAuth()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        let result
        if (ownOnly || user?.role === ROLES.USER) {
          result = await getMyReports()
        } else {
          result = await getAllReports()
        }
        setReports(Array.isArray(result) ? result : (result?.items || []))
      } catch (err) {
        setError(formatApiError(err))
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [ownOnly, user?.role])

  return (
    <PageTransition>
      <section className="panel">
        <div className="panel-heading compact">
          <div>
            <span className="section-label">Incident Reports</span>
            <h3>{ownOnly ? 'My Reports' : 'All Reports'}</h3>
          </div>
        </div>

        {loading ? <SkeletonTable /> : null}
        {error ? <p className="error-text">{error}</p> : null}

        {!loading && !error ? (
          <div className="table-shell">
            <div className="table-head">
              <span>ID</span>
              <span>Title</span>
              <span>Status</span>
              <span>Category</span>
              {ownOnly ? <span>Case Status</span> : null}
              {ownOnly ? <span>Remarks</span> : null}
              {ownOnly ? <span>Attachments</span> : null}
            </div>
            {reports.map((report) => (
              <div className="table-row" key={report.id}>
                <span>{report.id}</span>
                <span>{report.title}</span>
                <span>{report.status}</span>
                <span>{report.category}</span>
                {ownOnly ? <span>{report.caseStatus || 'Pending'}</span> : null}
                {ownOnly ? <span>{report.latestRemark || report.caseRemarks?.[0] || 'No remarks yet.'}</span> : null}
                {ownOnly ? (
                  <span>
                    {Array.isArray(report.attachments) && report.attachments.length
                      ? report.attachments
                          .map((item) => `${item.fileName}${item.fileSize ? ` (${item.fileSize} bytes)` : ''}`)
                          .join(', ')
                      : 'No attachments'}
                  </span>
                ) : null}
              </div>
            ))}
            {!reports.length ? <p className="muted-text">No reports found.</p> : null}
          </div>
        ) : null}
      </section>
    </PageTransition>
  )
}

export default ReportsPage

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js'
import PageTransition from '../../components/common/PageTransition'
import SkeletonTable from '../../components/common/SkeletonTable'
import { formatApiError } from '../../services/api'
import { getAnalyticsSummary, getAnalyticsChart } from '../../services/adminService'
import { getCases } from '../../services/caseService'
import api from '../../services/api'

Chart.register(BarController, CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function normalizeStatus(value) {
  const raw = String(value || '').toUpperCase()
  if (raw === 'UNDER_REVIEW' || raw === 'INVESTIGATING') {
    return 'IN_PROGRESS'
  }
  return raw
}

function toDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function AdminDashboard() {
  const navigate = useNavigate()
  const canvasRef = useRef(null)
  const chartRef = useRef(null)
  const [summary, setSummary] = useState({ totalCases: 0, pending: 0, resolved: 0, activeUsers: 0 })
  const [activeCases, setActiveCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dbStatus, setDbStatus] = useState({ operational: true, checking: true })
  const [cases, setCases] = useState([])

  // Check database connectivity
  useEffect(() => {
    const checkDbStatus = async () => {
      try {
        await api.get('/v1/admin/users', { params: { size: 1 } })
        setDbStatus({ operational: true, checking: false })
      } catch {
        setDbStatus({ operational: false, checking: false })
      }
    }
    checkDbStatus()
  }, [])

  useEffect(() => {
    const load = async () => {
      try {
        const [summaryData, casesData] = await Promise.all([
          getAnalyticsSummary().catch(() => ({})),
          getCases().catch(() => [])
        ])

        const casesList = Array.isArray(casesData) ? casesData : (casesData?.items || [])
        setCases(casesList)

        // Sort by created date and take recent 5 active (non-closed) cases
        const sortedCases = casesList
          .filter(c => normalizeStatus(c.caseStatus || c.status) !== 'CLOSED')
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
          .slice(0, 5)

        setSummary({
          totalCases: summaryData?.totalCases || casesList.length || 0,
          pending: summaryData?.pending || casesList.filter(c => {
            const status = normalizeStatus(c.caseStatus || c.status)
            return status === 'PENDING' || status === 'IN_PROGRESS'
          }).length || 0,
          resolved: summaryData?.resolved || casesList.filter(c => normalizeStatus(c.caseStatus || c.status) === 'RESOLVED').length || 0,
          activeUsers: summaryData?.activeUsers || 0,
        })
        setActiveCases(sortedCases)
      } catch (err) {
        setError(formatApiError(err))
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  // Chart data calculation
  const filteredCases = useMemo(() => {
    const cutoff = startOfDay(new Date())
    cutoff.setDate(cutoff.getDate() - 6)
    return cases.filter((item) => {
      const createdAt = item.createdAt ? new Date(item.createdAt) : null
      const rawStatus = normalizeStatus(item.caseStatus || item.status)
      return createdAt && !Number.isNaN(createdAt.getTime()) && createdAt >= cutoff && rawStatus !== 'CLOSED'
    })
  }, [cases])

  const weeklyData = useMemo(() => {
    const today = startOfDay(new Date())
    const days = []

    for (let offset = 6; offset >= 0; offset -= 1) {
      const day = new Date(today)
      day.setDate(today.getDate() - offset)
      const key = toDateKey(day)
      const dayCases = filteredCases.filter((item) => {
        const createdAt = item.createdAt ? new Date(item.createdAt) : null
        return createdAt && !Number.isNaN(createdAt.getTime()) && toDateKey(createdAt) === key
      })

      days.push({
        label: DAY_LABELS[day.getDay()],
        total: dayCases.length,
      })
    }

    return days
  }, [filteredCases])

  const chartScale = useMemo(() => {
    const highest = Math.max(0, ...weeklyData.map((item) => item.total))
    if (highest <= 10) {
      return { max: 10, step: 5 }
    }
    if (highest <= 20) {
      return { max: 20, step: 5 }
    }
    if (highest <= 50) {
      return { max: 50, step: 10 }
    }
    if (highest <= 100) {
      return { max: 100, step: 20 }
    }
    return { max: Math.ceil(highest / 50) * 50, step: 50 }
  }, [weeklyData])

  // Initialize Chart.js
  useEffect(() => {
    if (!canvasRef.current) return undefined

    if (chartRef.current) {
      chartRef.current.destroy()
      chartRef.current = null
    }

    const chart = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels: weeklyData.map((item) => item.label),
        datasets: [
          {
            label: 'Cases',
            data: weeklyData.map((item) => item.total),
            backgroundColor: '#356df3',
            borderColor: '#356df3',
            borderWidth: 0,
            borderRadius: 6,
            barThickness: 46,
            hoverBackgroundColor: '#2a5ed0',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        layout: {
          padding: {
            top: 12,
            right: 12,
            bottom: 8,
            left: 4,
          },
        },
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            enabled: true,
            callbacks: {
              label(context) {
                return `Cases: ${context.parsed.y}`
              },
            },
          },
        },
        scales: {
          x: {
            grid: {
              display: false,
            },
            ticks: {
              color: '#64748b',
              font: {
                size: 12,
                weight: '600',
              },
            },
          },
          y: {
            beginAtZero: true,
            min: 0,
            suggestedMax: chartScale.max,
            ticks: {
              color: '#64748b',
              font: {
                size: 12,
                weight: '600',
              },
              stepSize: chartScale.step,
              callback(value) {
                return Number.isInteger(Number(value)) ? String(value) : ''
              },
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.18)',
              lineWidth: 1,
            },
            border: {
              display: false,
            },
          },
        },
      },
    })

    chartRef.current = chart

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy()
        chartRef.current = null
      }
      chartRef.current = null
    }
  }, [weeklyData, chartScale])

  const handleNewCaseClick = () => {
    navigate('/cases/new')
  }

  const formatDate = (value) => {
    if (!value) return 'N/A'
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString()
  }

  return (
    <PageTransition>
      <section className="content-grid">
        <div className="panel dashboard-hero">
          <div>
            <span className="section-label">Admin Dashboard</span>
            <h3>Systems Overview</h3>
            <p className="muted-text">All non-closed cases from the last 7 days.</p>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '0.5rem' }}>
              {dbStatus.checking ? (
                <span className="status-badge" style={{ backgroundColor: '#f59e0b', color: 'white', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.875rem' }}>Checking Status...</span>
              ) : dbStatus.operational ? (
                <span className="status-badge" style={{ backgroundColor: '#10b981', color: 'white', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.875rem' }}>Status: Operational</span>
              ) : (
                <span className="status-badge" style={{ backgroundColor: '#ef4444', color: 'white', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.875rem' }}>Status: Offline</span>
              )}
            </div>
          </div>
          <div className="quick-actions">
            <button type="button" className="primary-button" onClick={handleNewCaseClick}>
              New Case Report
            </button>
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}

        <div className="dashboard-card-grid">
          <section className="panel metric-card">
            <span className="section-label">Total Cases</span>
            <strong>{loading ? '...' : summary.totalCases}</strong>
          </section>
          <section className="panel metric-card">
            <span className="section-label">Pending</span>
            <strong>{loading ? '...' : summary.pending}</strong>
          </section>
          <section className="panel metric-card">
            <span className="section-label">Resolved</span>
            <strong>{loading ? '...' : summary.resolved}</strong>
          </section>
          <section className="panel metric-card">
            <span className="section-label">Active Users</span>
            <strong>{loading ? '...' : summary.activeUsers}</strong>
          </section>
        </div>

        <section className="panel dashboard-chart-panel">
          <div className="panel-heading compact">
            <div>
              <span className="section-label">Case Status Overview</span>
              <h3>Past 7 Days</h3>
            </div>
          </div>

          <div className="dashboard-chart-frame">
            <canvas ref={canvasRef} className="dashboard-chart-canvas" aria-label="Case status chart" role="img" />
          </div>
        </section>

        <section className="panel" style={{ padding: '1.5rem', backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 style={{ margin: 0 }}>Active Case Tracking</h4>
            <Link to="/cases/manage" style={{ fontSize: '0.875rem', color: '#3b82f6', textDecoration: 'none' }}>View All Cases</Link>
          </div>
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                <th style={{ padding: '0.75rem 0' }}>Case Number</th>
                <th style={{ padding: '0.75rem 0' }}>Title</th>
                <th style={{ padding: '0.75rem 0' }}>Status</th>
                <th style={{ padding: '0.75rem 0' }}>Priority</th>
                <th style={{ padding: '0.75rem 0' }}>Created</th>
              </tr>
            </thead>
            <tbody>
              {activeCases.map((c) => (
                <tr key={c.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '0.75rem 0', fontWeight: '500', color: '#3b82f6' }}>{c.caseNumber || `#${c.id.substring(0, 8)}`}</td>
                  <td style={{ padding: '0.75rem 0' }}>{c.title || 'Untitled'}</td>
                  <td style={{ padding: '0.75rem 0' }}>
                    <span className={`status-badge ${(c.caseStatus || c.status || '').toLowerCase()}`}>
                      {c.caseStatus || c.status || 'PENDING'}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem 0' }}>{c.priority || 'Medium'}</td>
                  <td style={{ padding: '0.75rem 0', fontSize: '0.875rem', color: '#64748b' }}>{formatDate(c.createdAt)}</td>
                </tr>
              ))}
              {activeCases.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ padding: '1rem 0', textAlign: 'center', color: '#64748b' }}>No active cases found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </section>
    </PageTransition>
  )
}

export default AdminDashboard

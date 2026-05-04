import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarController, BarElement, CategoryScale, Chart, Legend, LinearScale, Tooltip } from 'chart.js'
import { jsPDF } from 'jspdf'
import PageTransition from '../../components/common/PageTransition'
import { formatApiError } from '../../services/api'
import { getMyReports } from '../../services/reportService'
import { drawReportHeader, drawRow, drawSectionTitle, drawStatCard } from '../../utils/pdfReport'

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

function UserDashboard() {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await getMyReports()
        setReports(Array.isArray(data) ? data : (data?.items || []))
      } catch (err) {
        setError(formatApiError(err))
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const stats = useMemo(() => {
    const total = reports.length
    const pending = reports.filter((item) => {
      const status = normalizeStatus(item.caseStatus || item.status)
      return status === 'PENDING' || status === 'IN_PROGRESS'
    }).length
    const resolved = reports.filter((item) => normalizeStatus(item.caseStatus || item.status) === 'RESOLVED').length
    return { total, pending, resolved }
  }, [reports])

  const weeklyData = useMemo(() => {
    const today = startOfDay(new Date())
    const days = []

    for (let offset = 6; offset >= 0; offset -= 1) {
      const day = new Date(today)
      day.setDate(today.getDate() - offset)
      const key = toDateKey(day)
      const dayReports = reports.filter((item) => {
        const createdAt = item.createdAt ? new Date(item.createdAt) : null
        return createdAt && !Number.isNaN(createdAt.getTime()) && toDateKey(createdAt) === key
      })

      days.push({
        label: DAY_LABELS[day.getDay()],
        total: dayReports.length,
        pending: dayReports.filter((item) => {
          const status = normalizeStatus(item.caseStatus || item.status)
          return status === 'PENDING' || status === 'IN_PROGRESS'
        }).length,
        resolved: dayReports.filter((item) => normalizeStatus(item.caseStatus || item.status) === 'RESOLVED').length,
      })
    }

    return days
  }, [reports])

  const chartScale = useMemo(() => {
    const highest = Math.max(0, ...weeklyData.map((item) => item.total))
    if (highest <= 10) return { max: 10, step: 5 }
    if (highest <= 20) return { max: 20, step: 5 }
    if (highest <= 50) return { max: 50, step: 10 }
    if (highest <= 100) return { max: 100, step: 20 }
    return { max: Math.ceil(highest / 50) * 50, step: 50 }
  }, [weeklyData])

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
            label: 'My reports',
            data: weeklyData.map((item) => item.total),
            backgroundColor: '#356df3',
            borderColor: '#356df3',
            borderWidth: 0,
            borderRadius: 6,
            barThickness: 42,
            hoverBackgroundColor: '#2a5ed0',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: true,
            callbacks: {
              label(context) {
                return `Reports: ${context.parsed.y}`
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#64748b',
              font: { size: 12, weight: '600' },
            },
          },
          y: {
            beginAtZero: true,
            min: 0,
            suggestedMax: chartScale.max,
            ticks: {
              stepSize: chartScale.step,
              color: '#64748b',
              font: { size: 12, weight: '600' },
            },
            grid: {
              color: 'rgba(148, 163, 184, 0.18)',
            },
            border: { display: false },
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
    }
  }, [weeklyData, chartScale])

  const downloadPdf = async () => {
    if (!canvasRef.current) return

    setExporting(true)
    try {
      const doc = new jsPDF('landscape', 'pt', 'a4')
      const pageWidth = doc.internal.pageSize.getWidth()
      const chartImage = canvasRef.current.toDataURL('image/png', 1)
      const margin = 36

      drawReportHeader(doc, {
        title: 'CaSecure User Report',
        subtitle: 'My report activity for the last 7 days',
        generatedAt: new Date().toLocaleString(),
        accent: [53, 109, 243],
      })

      drawStatCard(doc, { x: 36, y: 94, w: 170, h: 64, label: 'Total Cases', value: stats.total })
      drawStatCard(doc, { x: 216, y: 94, w: 170, h: 64, label: 'Pending', value: stats.pending })
      drawStatCard(doc, { x: 396, y: 94, w: 170, h: 64, label: 'Resolved', value: stats.resolved })

      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(215, 226, 239)
      doc.roundedRect(36, 172, pageWidth - 72, 214, 12, 12, 'FD')
      drawSectionTitle(doc, { title: 'Analytics Graph', x: 52, y: 192 })
      doc.addImage(chartImage, 'PNG', 48, 205, pageWidth - 96, 166)

      drawSectionTitle(doc, { title: '7-Day Breakdown', x: 52, y: 420 })

      const dataStartY = 438
      weeklyData.forEach((item, index) => {
        drawRow(doc, {
          x: 36,
          y: dataStartY + index * 24,
          width: pageWidth - 72,
          left: item.label,
          right: `Total ${item.total} | Pending ${item.pending} | Resolved ${item.resolved}`,
          fill: index % 2 === 0 ? [248, 250, 252] : [255, 255, 255],
        })
      })

      doc.save('casecure-user-report.pdf')
    } finally {
      setExporting(false)
    }
  }

  return (
    <PageTransition>
      <section className="content-grid">
        <div className="panel dashboard-hero">
          <div>
            <span className="section-label">User Dashboard</span>
            <h3>My Report Overview</h3>
            <p className="muted-text">Track the cases you created and follow their current status.</p>
          </div>
          <div className="quick-actions">
            <button type="button" className="ghost-button toolbar-download-button" onClick={downloadPdf} disabled={exporting || loading}>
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
              <span>{exporting ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
            <Link className="primary-button" to="/reports/new">Create Report</Link>
            <Link className="ghost-button" to="/reports/my">View My Reports</Link>
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}

        <div className="dashboard-card-grid">
          <section className="panel metric-card">
            <span className="section-label">Total Cases</span>
            <strong>{loading ? '...' : stats.total}</strong>
          </section>
          <section className="panel metric-card">
            <span className="section-label">Pending</span>
            <strong>{loading ? '...' : stats.pending}</strong>
          </section>
          <section className="panel metric-card">
            <span className="section-label">Resolved</span>
            <strong>{loading ? '...' : stats.resolved}</strong>
          </section>
        </div>

        <section className="panel dashboard-chart-panel">
          <div className="panel-heading compact">
            <div>
              <span className="section-label">My Report Activity</span>
              <h3>Past 7 Days</h3>
            </div>
          </div>

          <div className="dashboard-chart-frame">
            <canvas ref={canvasRef} className="dashboard-chart-canvas" aria-label="My report activity chart" role="img" />
          </div>
        </section>
      </section>
    </PageTransition>
  )
}

export default UserDashboard

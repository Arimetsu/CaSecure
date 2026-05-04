import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js'
import { jsPDF } from 'jspdf'
import PageTransition from '../../components/common/PageTransition'
import { getCases } from '../../services/caseService'
import { formatApiError } from '../../services/api'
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

function StaffDashboard() {
  const canvasRef = useRef(null)
  const chartRef = useRef(null)
  const [cases, setCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await getCases()
        const list = Array.isArray(data) ? data : (data?.items || [])
        setCases(list)
      } catch (err) {
        setError(formatApiError(err))
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  const filteredCases = useMemo(() => {
    const cutoff = startOfDay(new Date())
    cutoff.setDate(cutoff.getDate() - 6)
    return cases.filter((item) => {
      const createdAt = item.createdAt ? new Date(item.createdAt) : null
      const rawStatus = normalizeStatus(item.caseStatus || item.status)
      return createdAt && !Number.isNaN(createdAt.getTime()) && createdAt >= cutoff && rawStatus !== 'CLOSED'
    })
  }, [cases])

  const stats = useMemo(() => {
    const total = filteredCases.length
    const resolved = filteredCases.filter((item) => normalizeStatus(item.caseStatus || item.status) === 'RESOLVED').length
    const pending = filteredCases.filter((item) => {
      const status = normalizeStatus(item.caseStatus || item.status)
      return status === 'PENDING' || status === 'IN_PROGRESS'
    }).length
    return { total, resolved, pending }
  }, [filteredCases])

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

  const downloadPdf = async () => {
    if (!canvasRef.current) return

    setExporting(true)
    try {
      const doc = new jsPDF('landscape', 'pt', 'a4')
      const pageWidth = doc.internal.pageSize.getWidth()
      const chartImage = canvasRef.current.toDataURL('image/png', 1)

      drawReportHeader(doc, {
        title: 'CaSecure Case Manager Report',
        subtitle: 'Non-closed case analytics for the last 7 days',
        generatedAt: new Date().toLocaleString(),
        accent: [37, 99, 235],
      })

      drawStatCard(doc, { x: 36, y: 94, w: 170, h: 64, label: 'Total Cases', value: stats.total, accent: [37, 99, 235] })
      drawStatCard(doc, { x: 216, y: 94, w: 170, h: 64, label: 'Pending', value: stats.pending, accent: [37, 99, 235] })
      drawStatCard(doc, { x: 396, y: 94, w: 170, h: 64, label: 'Resolved', value: stats.resolved, accent: [37, 99, 235] })

      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(215, 226, 239)
      doc.roundedRect(36, 172, pageWidth - 72, 214, 12, 12, 'FD')
      drawSectionTitle(doc, { title: 'Case Analytics Graph', x: 52, y: 192, accent: [37, 99, 235] })
      doc.addImage(chartImage, 'PNG', 48, 205, pageWidth - 96, 166)

      drawSectionTitle(doc, { title: '7-Day Breakdown', x: 52, y: 420, accent: [37, 99, 235] })
      weeklyData.forEach((item, index) => {
        drawRow(doc, {
          x: 36,
          y: 438 + index * 24,
          width: pageWidth - 72,
          left: item.label,
          right: `Total ${item.total}`,
          fill: index % 2 === 0 ? [248, 250, 252] : [255, 255, 255],
        })
      })

      doc.save('casecure-case-manager-report.pdf')
    } finally {
      setExporting(false)
    }
  }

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
  }, [weeklyData])

  return (
    <PageTransition>
      <section className="content-grid">
        <div className="panel dashboard-hero">
          <div>
            <span className="section-label">Case Manager Dashboard</span>
            <h3>Systems Overview</h3>
            <p className="muted-text">All non-closed cases from the last 7 days.</p>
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
              <span className="section-label">Case Status Overview</span>
              <h3>Past 7 Days</h3>
            </div>
          </div>

          <div className="dashboard-chart-frame">
            <canvas ref={canvasRef} className="dashboard-chart-canvas" aria-label="Case status chart" role="img" />
          </div>
        </section>
      </section>
    </PageTransition>
  )
}

export default StaffDashboard

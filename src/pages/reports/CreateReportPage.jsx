import { useEffect, useState } from 'react'
import PageTransition from '../../components/common/PageTransition'
import IncidentReportForm from '../../components/forms/IncidentReportForm'
import { createReport } from '../../services/reportService'
import { formatApiError } from '../../services/api'

const FLASH_KEY = 'casecure.report.flash'

function CreateReportPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(() => sessionStorage.getItem(FLASH_KEY) || '')

  useEffect(() => {
    if (success) {
      sessionStorage.removeItem(FLASH_KEY)
    }
  }, [success])

  const submit = async (payload) => {
    setLoading(true)
    setError('')
    setSuccess('')
    try {
      await createReport(payload)
      sessionStorage.setItem(FLASH_KEY, 'Incident report submitted successfully.')
      window.location.reload()
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageTransition>
      <section className="content-grid">
        <IncidentReportForm onSubmit={submit} loading={loading} />

        {error ? <p className="error-text">{error}</p> : null}
        {success ? <p className="success-text">{success}</p> : null}
      </section>
    </PageTransition>
  )
}

export default CreateReportPage

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageTransition from '../../components/common/PageTransition'
import IncidentReportForm from '../../components/forms/IncidentReportForm'
import { formatApiError } from '../../services/api'
import api from '../../services/api'

const FLASH_KEY = 'casecure.case.flash'

function AdminCreateCasePage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(() => sessionStorage.getItem(FLASH_KEY) || '')

  useEffect(() => {
    if (success) {
      sessionStorage.removeItem(FLASH_KEY)
    }
  }, [success])

  const handleCreateCase = async (formData) => {
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const payload = new FormData()
      payload.append('title', formData.title)
      payload.append('description', formData.description)
      payload.append('category', formData.category)
      payload.append('priority', formData.priority || 'MEDIUM')
      
      if (formData.file) {
        payload.append('file', formData.file)
      }

      await api.post('/cases', payload)

      sessionStorage.setItem(FLASH_KEY, 'Case created successfully!')
      navigate('/cases/history')
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageTransition>
      <section className="content-grid" style={{ maxWidth: '860px', margin: '0 auto' }}>
        {error && <p className="error-text" style={{ marginBottom: '1rem' }}>{error}</p>}
        {success && <p className="success-text" style={{ marginBottom: '1rem' }}>{success}</p>}

        <IncidentReportForm
          onSubmit={handleCreateCase}
          loading={loading}
          title="New Case"
          subtitle="File a new case report for case management review. Use the priority selector to set urgency."
          submitLabel="File Case"
        />
      </section>
    </PageTransition>
  )
}

export default AdminCreateCasePage

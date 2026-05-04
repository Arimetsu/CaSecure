import { useState } from 'react'

const priorityOptions = ['LOW', 'MEDIUM', 'HIGH']

function IncidentReportForm({
  onSubmit,
  loading,
  title = 'New Report',
  subtitle = 'Submit a new incident for review. Provide as much detail as possible so the case team can act quickly.',
  submitLabel = 'File Case Report',
  showDraftButton = true,
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    priorityLevel: priorityOptions[0],
    file: null,
  })
  const [fileError, setFileError] = useState('')

  const handleFileChange = (event) => {
    setFileError('')
    const file = event.target.files?.[0]
    if (file) {
      const allowedTypes = ['image/png', 'image/jpeg', 'application/pdf']
      const extensionValid = file.name.match(/\.(png|jpg|jpeg|pdf)$/i)

      if (!allowedTypes.includes(file.type) && !extensionValid) {
        setFileError('Invalid file type. Only PNG, JPG, JPEG, and PDF are allowed.')
        setForm((prev) => ({ ...prev, file: null }))
        event.target.value = ''
        return
      }
    }
    setForm((prev) => ({ ...prev, file: file || null }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (fileError) return

    onSubmit({
      ...form,
      category: form.priorityLevel,
    })
  }

  const priorityMeta = {
    LOW: { label: 'Low', tone: 'low' },
    MEDIUM: { label: 'Medium', tone: 'medium' },
    HIGH: { label: 'High', tone: 'high' },
  }

  return (
    <form className="report-builder" onSubmit={handleSubmit}>
      <div className="report-builder__header">
        <h3>{title}</h3>
        <p className="muted-text">{subtitle}</p>
      </div>

      <div className="report-builder__grid">
        <div className="report-builder__main">
          <label className="builder-field">
            <span>Incident Title</span>
            <input
              type="text"
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              required
              minLength={5}
              placeholder="Briefly describe the issue"
            />
          </label>

          <label className="builder-field">
            <span>Narrative Description</span>
            <textarea
              rows={8}
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              required
              minLength={10}
              placeholder="Provide a detailed chronological account of the incident."
            />
          </label>

          <div className="builder-footer">
            <div className="builder-file">
              <span>Evidence & Attachments</span>
              <label className="builder-dropzone">
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.pdf"
                  onChange={handleFileChange}
                />
                <strong>Drag attachments here or browse</strong>
                <small>PNG, JPG, JPEG, and PDF files only</small>
              </label>
              {fileError ? <p className="error-text report-field__message">{fileError}</p> : null}
              {form.file ? <p className="builder-file__name">{form.file.name}</p> : null}
            </div>

            <div className="builder-actions">
              {showDraftButton ? (
                <button type="button" className="ghost-button" disabled={loading}>
                  Save Draft
                </button>
              ) : null}
              <button type="submit" className="primary-button" disabled={loading || !!fileError}>
                {loading ? 'Submitting...' : submitLabel}
              </button>
            </div>
          </div>
        </div>

        <aside className="report-builder__side">
          <section className="classification-card">
            <h4>Classification</h4>
            <div className="classification-block">
              <span>Priority Level</span>
              <div className="priority-grid">
                {priorityOptions.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`priority-option ${form.priorityLevel === option ? 'active' : ''}`}
                    onClick={() => setForm((prev) => ({ ...prev, priorityLevel: option }))}
                  >
                    <span className={`priority-dot ${priorityMeta[option].tone}`} />
                    <span>{priorityMeta[option].label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="classification-preview">
              <span>Selected Priority</span>
              <strong className={`priority-chip ${priorityMeta[form.priorityLevel].tone}`}>
                {priorityMeta[form.priorityLevel].label}
              </strong>
            </div>
          </section>

          <section className="artifact-card">
            <h4>Attachment Status</h4>
            <p>{form.file ? 'One attachment ready for submission.' : 'No attachment selected yet.'}</p>
          </section>
        </aside>
      </div>
    </form>
  )
}

export default IncidentReportForm

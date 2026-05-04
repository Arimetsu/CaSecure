import { useEffect, useState } from 'react'

const statusOptions = ['PENDING', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']

function CaseUpdateForm({ onSubmit, onCancel, loading, initialStatus = statusOptions[0] }) {
  const [form, setForm] = useState({
    status: initialStatus,
    remarks: '',
  })

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      status: initialStatus,
    }))
  }, [initialStatus])

  const submit = (event) => {
    event.preventDefault()
    onSubmit(form)
  }

  return (
    <form className="auth-form case-update-form" onSubmit={submit}>
      <label>
        Status
        <select
          value={form.status}
          onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}
        >
          {statusOptions.map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </label>

      <label>
        Remarks
        <textarea
          rows={4}
          value={form.remarks}
          onChange={(event) => setForm((prev) => ({ ...prev, remarks: event.target.value }))}
          required
          minLength={5}
        />
      </label>

      <div className="case-update-form__actions">
        <button
          type="button"
          className="ghost-button"
          onClick={onCancel}
          disabled={loading}
        >
          Cancel
        </button>
        <button type="submit" className="primary-button" disabled={loading}>
          {loading ? 'Saving changes...' : 'Apply Update'}
        </button>
      </div>
    </form>
  )
}

export default CaseUpdateForm

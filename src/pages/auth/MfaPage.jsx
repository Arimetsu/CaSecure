import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageTransition from '../../components/common/PageTransition'
import { useAuth } from '../../context/AuthContext'
import { formatApiError } from '../../services/api'

function MfaPage() {
  const [otpCode, setOtpCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const { verifyMfa, getDefaultPath } = useAuth()
  const navigate = useNavigate()

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await verifyMfa(otpCode)
      navigate(getDefaultPath(), { replace: true })
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageTransition>
      <section className="auth-shell">
        <div className="auth-panel">
          <h2>Sign-In Verification</h2>
          <p className="muted-text">Enter the one-time code sent to your email to finish signing in.</p>
          <form className="auth-form" onSubmit={submit}>
            <label>
              Email Code
              <input
                type="text"
                value={otpCode}
                onChange={(event) => setOtpCode(event.target.value)}
                maxLength={10}
                required
              />
            </label>
            {error ? <p className="error-text">{error}</p> : null}
            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify Code'}
            </button>
          </form>
        </div>
      </section>
    </PageTransition>
  )
}

export default MfaPage

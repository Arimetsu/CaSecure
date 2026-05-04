import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PageTransition from '../../components/common/PageTransition'
import { requestPasswordResetCode } from '../../services/authService'
import { formatApiError } from '../../services/api'

function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleRequestCode = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      await requestPasswordResetCode({ email })
      setSuccess('Email found. Verification code sent.')
      setTimeout(() => {
        navigate('/forgot-password/code', { state: { email: email.trim() } })
      }, 700)
    } catch (err) {
      if (err?.response?.status === 404) {
        setError('Email not found. Please check and try again.')
      } else {
        setError(formatApiError(err))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageTransition>
      <section className="auth-shell auth-modern-shell auth-clean-shell">
        <div className="auth-panel auth-modern-panel recover-panel auth-clean-panel">
          <div className="recover-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24">
              <path d="M4 7h16v10H4z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 8l8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <h2>Forgot Password</h2>
          <p className="muted-text">Please enter your registered email ID.</p>

          <form className="auth-form" onSubmit={handleRequestCode}>
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@gmail.com"
                required
              />
            </label>

            {error ? <p className="error-text">{error}</p> : null}
            {success ? <p className="success-text">{success}</p> : null}

            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Checking email...' : 'Next'}
            </button>
          </form>

          <p className="muted-text auth-footer-link">Remember your password? <Link to="/login">Back to Sign In</Link></p>
        </div>
      </section>
    </PageTransition>
  )
}

export default ForgotPasswordPage

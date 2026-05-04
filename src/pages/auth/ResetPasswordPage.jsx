import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import PageTransition from '../../components/common/PageTransition'
import { formatApiError } from '../../services/api'
import { confirmPasswordReset } from '../../services/authService'

const PASSWORD_RULES = [
  { key: 'length', label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { key: 'uppercase', label: 'At least 1 uppercase letter', test: (value) => /[A-Z]/.test(value) },
  { key: 'lowercase', label: 'At least 1 lowercase letter', test: (value) => /[a-z]/.test(value) },
  { key: 'number', label: 'At least 1 number', test: (value) => /\d/.test(value) },
  { key: 'special', label: 'At least 1 special character', test: (value) => /[^A-Za-z0-9]/.test(value) },
]

function ResetPasswordPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const email = useMemo(() => (location.state?.email || '').trim(), [location.state])
  const code = useMemo(() => (location.state?.code || '').trim(), [location.state])

  const [form, setForm] = useState({
    newPassword: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const isStrongPassword = (value) => PASSWORD_RULES.every((rule) => rule.test(value))

  const passwordRuleState = PASSWORD_RULES.map((rule) => ({
    ...rule,
    satisfied: rule.test(form.newPassword),
  }))

  useEffect(() => {
    if (!email || !code) {
      navigate('/forgot-password', { replace: true })
    }
  }, [email, code, navigate])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (form.newPassword !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (!isStrongPassword(form.newPassword)) {
      setError('Password must include uppercase, lowercase, number, special character, and be at least 8 characters.')
      return
    }

    setLoading(true)
    try {
      await confirmPasswordReset({
        email,
        code,
        newPassword: form.newPassword,
      })
      setSuccess('Password reset successful. Redirecting to sign in...')
      setTimeout(() => navigate('/login'), 900)
    } catch (err) {
      setError(formatApiError(err))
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
              <path d="M12 2l7 3v6c0 5-3.2 9-7 11-3.8-2-7-6-7-11V5l7-3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M9.5 12.1l1.9 1.9 3.3-3.3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <h2>Reset your password</h2>
          <p className="muted-text">Please enter a new password.</p>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label>
              New password
              <div className="password-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.newPassword}
                  onChange={(event) => setForm((prev) => ({ ...prev, newPassword: event.target.value }))}
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="password-visibility-button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
                    {showPassword ? <path d="M3 3l18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /> : null}
                  </svg>
                </button>
              </div>
              <ul className="password-rules" aria-live="polite">
                {passwordRuleState.map((rule) => (
                  <li key={rule.key} className={rule.satisfied ? 'valid' : ''}>
                    {rule.label}
                  </li>
                ))}
              </ul>
            </label>

            <label>
              Re-enter password
              <div className="password-input-wrap">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(event) => setForm((prev) => ({ ...prev, confirmPassword: event.target.value }))}
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="password-visibility-button"
                  aria-label={showConfirmPassword ? 'Hide password confirmation' : 'Show password confirmation'}
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
                    {showConfirmPassword ? <path d="M3 3l18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /> : null}
                  </svg>
                </button>
              </div>
            </label>

            {error ? <p className="error-text">{error}</p> : null}
            {success ? <p className="success-text">{success}</p> : null}

            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Updating password...' : 'Reset Password'}
            </button>
          </form>

          <p className="muted-text auth-footer-link">Need a new code? <Link to="/forgot-password/code" state={{ email }}>Go to code page</Link></p>
        </div>
      </section>
    </PageTransition>
  )
}

export default ResetPasswordPage

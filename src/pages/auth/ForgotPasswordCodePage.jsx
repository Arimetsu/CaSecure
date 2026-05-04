import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import PageTransition from '../../components/common/PageTransition'
import { formatApiError } from '../../services/api'
import { requestPasswordResetCode, verifyPasswordResetCode } from '../../services/authService'

const RESEND_SECONDS = 30

function ForgotPasswordCodePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const email = useMemo(() => (location.state?.email || '').trim(), [location.state])

  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [resendSecondsLeft, setResendSecondsLeft] = useState(RESEND_SECONDS)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (!email) {
      navigate('/forgot-password', { replace: true })
    }
  }, [email, navigate])

  useEffect(() => {
    if (resendSecondsLeft <= 0) {
      return undefined
    }

    const timer = window.setInterval(() => {
      setResendSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [resendSecondsLeft])

  const codeValue = code.join('')

  const handleCodeChange = (index, value) => {
    const digit = value.replace(/\D/g, '').slice(-1)
    setCode((prev) => {
      const next = [...prev]
      next[index] = digit
      return next
    })

    if (digit && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`)
      nextInput?.focus()
    }
  }

  const handleCodeKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !code[index] && index > 0) {
      const previousInput = document.getElementById(`otp-input-${index - 1}`)
      previousInput?.focus()
    }
  }

  const handleVerifyCode = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (codeValue.length !== 6) {
      setError('Please enter the 6-digit verification code.')
      return
    }

    setLoading(true)
    try {
      await verifyPasswordResetCode({ email, code: codeValue })
      navigate('/reset-password', { state: { email, code: codeValue } })
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setLoading(false)
    }
  }

  const handleResendCode = async () => {
    if (resendSecondsLeft > 0) {
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')
    try {
      await requestPasswordResetCode({ email })
      setSuccess('A new code has been sent to your email.')
      setResendSecondsLeft(RESEND_SECONDS)
      setCode(['', '', '', '', '', ''])
      const firstInput = document.getElementById('otp-input-0')
      firstInput?.focus()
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

          <h2>Forgot Password</h2>
          <p className="muted-text">Please enter your verification code.</p>
          <p className="muted-text otp-target-email">We will send a verification code to your registered email ID.</p>

          <form className="auth-form" onSubmit={handleVerifyCode}>
            <div className="otp-input-grid" role="group" aria-label="Verification code input">
              {code.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-input-${index}`}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  className="otp-input"
                  value={digit}
                  onChange={(event) => handleCodeChange(index, event.target.value)}
                  onKeyDown={(event) => handleCodeKeyDown(index, event)}
                  required
                />
              ))}
            </div>

            {error ? <p className="error-text">{error}</p> : null}
            {success ? <p className="success-text">{success}</p> : null}

            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Checking code...' : 'Done'}
            </button>
          </form>

          <div className="otp-resend-row">
            <button
              type="button"
              className="ghost-button"
              onClick={handleResendCode}
              disabled={loading || resendSecondsLeft > 0}
            >
              {resendSecondsLeft > 0 ? `Resend in ${resendSecondsLeft}s` : 'Resend Code'}
            </button>
          </div>

          <p className="muted-text auth-footer-link">Wrong email? <Link to="/forgot-password">Go back</Link></p>
        </div>
      </section>
    </PageTransition>
  )
}

export default ForgotPasswordCodePage

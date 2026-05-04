import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatApiError } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import PageTransition from '../../components/common/PageTransition'
import LoginForm from '../../components/forms/LoginForm'
import { getDefaultPathForRole } from '../../utils/roles'

function ShieldBrandMark() {
  return (
    <div className="auth-brand-lockup" aria-label="CaSecure brand">
      <span className="auth-brand-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22">
          <path
            d="M12 2l7 3v6c0 5-3.2 9-7 11-3.8-2-7-6-7-11V5l7-3z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M9.5 12.1l1.9 1.9 3.3-3.3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="auth-brand-title">CaSecure</span>
    </div>
  )
}

function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (credentials) => {
    setLoading(true)
    setError('')

    try {
      const result = await login(credentials)
      if (result.requiresMfa) {
        navigate('/mfa')
        return
      }
      const redirectPath = getDefaultPathForRole(result.user?.role || credentials.role)
      navigate(redirectPath, { replace: true })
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
          <ShieldBrandMark />
          <h2>Welcome Back</h2>
          <p className="muted-text">Enter your credentials to sign in. If MFA is enabled, a code will be sent to your email after login.</p>
          <LoginForm
            onSubmit={handleLogin}
            loading={loading}
            error={error}
            onForgotPassword={() => navigate('/forgot-password')}
          />
          <p className="muted-text auth-footer-link">Don't have an account? <Link to="/register">Sign up</Link></p>
        </div>
      </section>
    </PageTransition>
  )
}

export default LoginPage

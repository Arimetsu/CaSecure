import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatApiError } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import PageTransition from '../../components/common/PageTransition'
import RegisterForm from '../../components/forms/RegisterForm'

function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleRegister = async (payload) => {
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      await register(payload)
      setSuccess('Registration successful. You can now sign in.')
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
        <div className="auth-panel auth-modern-panel auth-modern-register-panel auth-clean-panel">
          <p className="auth-kicker">Fortified Access Protocol</p>
          <h2>Secure Enrollment</h2>
          <p className="muted-text">Establish your identity with CaSecure. All data is processed via encrypted channels.</p>
          <RegisterForm onSubmit={handleRegister} loading={loading} error={error} />
          {success ? <p className="success-text">{success}</p> : null}
          <p className="muted-text auth-footer-link">Already part of the network? <Link to="/login">Authenticate Login</Link></p>
        </div>
      </section>
    </PageTransition>
  )
}

export default RegisterPage

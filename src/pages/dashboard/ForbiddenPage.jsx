import { Link, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import PageTransition from '../../components/common/PageTransition'
import { useAuth } from '../../context/AuthContext'
import { getDefaultPathForRole } from '../../utils/roles'

function ForbiddenPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  useEffect(() => {
    const target = user ? getDefaultPathForRole(user.role) : '/login'
    const timer = window.setTimeout(() => {
      navigate(target, { replace: true })
    }, 900)

    return () => window.clearTimeout(timer)
  }, [navigate, user])

  return (
    <PageTransition>
      <section className="auth-shell">
        <div className="auth-panel">
          <h2>Access Denied</h2>
          <p className="muted-text">Your current role does not have permission to access this page.</p>
          <Link className="primary-button" to="/">Return Home</Link>
        </div>
      </section>
    </PageTransition>
  )
}

export default ForbiddenPage

import { Link } from 'react-router-dom'
import PageTransition from '../../components/common/PageTransition'

function NotFoundPage() {
  return (
    <PageTransition>
      <section className="auth-shell">
        <div className="auth-panel">
          <h2>Page Not Found</h2>
          <p className="muted-text">The resource you are looking for does not exist.</p>
          <Link className="primary-button" to="/">Go to Dashboard</Link>
        </div>
      </section>
    </PageTransition>
  )
}

export default NotFoundPage

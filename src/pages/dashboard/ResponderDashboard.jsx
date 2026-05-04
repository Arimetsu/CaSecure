import { Link } from 'react-router-dom'
import PageTransition from '../../components/common/PageTransition'

function ResponderDashboard() {
  return (
    <PageTransition>
      <div className="content-grid">
        <section className="panel">
          <span className="section-label">ROLE_RESPONDER</span>
          <h3>Responder Operations</h3>
          <p className="muted-text">Review all incident submissions, update statuses, and add case remarks.</p>
          <div className="quick-actions">
            <Link className="primary-button" to="/reports/all">Open Reports Queue</Link>
            <Link className="ghost-button" to="/cases/manage">Manage Cases</Link>
          </div>
        </section>
      </div>
    </PageTransition>
  )
}

export default ResponderDashboard

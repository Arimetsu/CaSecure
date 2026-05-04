import { useNavigate, NavLink } from 'react-router-dom'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { ROLE_LABELS } from '../../utils/roles'
import Modal from '../common/Modal'

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [logoutOpen, setLogoutOpen] = useState(false)

  const confirmLogout = async () => {
    await logout()
    setLogoutOpen(false)
    navigate('/login', { replace: true })
  }

  return (
    <header className="navbar">
      <div>
        <h1 className="brand">CaSecure</h1>
        <p className="muted-text">Secure Incident Reporting and Case Tracking</p>
      </div>

      <div className="nav-right">
        <motion.span
          className="status-pill idle"
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {ROLE_LABELS[user?.role] || 'Unknown Role'}
        </motion.span>

        <NavLink className="ghost-button" to="/profile">Profile</NavLink>
        <button type="button" className="ghost-button danger" onClick={() => setLogoutOpen(true)}>Logout</button>
      </div>

      <Modal title="Log out" open={logoutOpen} onClose={() => setLogoutOpen(false)} className="modal-card--confirm">
        <div className="confirm-dialog">
          <p className="muted-text">Do you really want to log out?</p>
          <div className="confirm-dialog__actions">
            <button type="button" className="ghost-button" onClick={() => setLogoutOpen(false)}>
              Cancel
            </button>
            <button type="button" className="primary-button" onClick={confirmLogout}>
              Log out
            </button>
          </div>
        </div>
      </Modal>
    </header>
  )
}

export default Navbar

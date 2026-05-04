import { useEffect, useMemo, useState } from 'react'
import PageTransition from '../../components/common/PageTransition'
import { useAuth } from '../../context/AuthContext'
import { enableMfa, disableMfa } from '../../services/authService'
import { ROLE_LABELS, ROLES, normalizeRole } from '../../utils/roles'

function normalizeDigits(value, maxLength = 10) {
  return String(value || '').replace(/\D/g, '').slice(0, maxLength)
}

function formatMobileDisplay(digits) {
  const value = normalizeDigits(digits, 10)
  if (value.length <= 3) return value
  if (value.length <= 6) return `${value.slice(0, 3)} ${value.slice(3)}`
  return `${value.slice(0, 3)} ${value.slice(3, 6)} ${value.slice(6)}`
}

function extractPhoneDigits(phoneNumber) {
  const digits = String(phoneNumber || '').replace(/\D/g, '')
  if (digits.startsWith('63')) {
    return digits.slice(2).slice(0, 10)
  }
  return digits.slice(0, 10)
}

function buildInitialForm(user) {
  return {
    fullName: [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.username || '',
    email: user?.email || '',
    phoneDigits: extractPhoneDigits(user?.phoneNumber),
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  }
}

function formatDateTime(value) {
  if (!value) return 'N/A'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleString()
}

function ProfilePage() {
  const { user, refreshCurrentUser } = useAuth()
  const role = normalizeRole(user?.role)
  const roleLabel = ROLE_LABELS[role] || 'Account'

  const [form, setForm] = useState(() => buildInitialForm(user))
  const [savingMfa, setSavingMfa] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    setForm(buildInitialForm(user))
    setError('')
    setSuccess('')
  }, [user])

  const avatarLabel = useMemo(() => {
    const parts = String(form.fullName || user?.username || 'U').trim().split(/\s+/).filter(Boolean)
    const first = parts[0]?.charAt(0) || 'U'
    const last = parts[1]?.charAt(0) || ''
    return `${first}${last}`.trim()
  }, [form.fullName, user])

  const sessionInfo = user?.sessionInfo || {}
  const securityLevel = role === ROLES.ADMIN ? 'Maximum' : role === ROLES.STAFF ? 'Elevated' : 'Standard'

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleDiscard = () => {
    setForm(buildInitialForm(user))
    setError('')
    setSuccess('')
  }

  const handleSave = () => {
    const phoneDigits = normalizeDigits(form.phoneDigits, 10)
    if (!/^9\d{9}$/.test(phoneDigits)) {
      setError('Contact number must be exactly 10 digits in the format 9XX XXX XXXX.')
      setSuccess('')
      return
    }

    setError('')
    setSuccess('Profile changes are ready to be saved.')
  }

  const handleEnableMfa = async () => {
    setSavingMfa(true)
    setError('')
    setSuccess('')
    try {
      await enableMfa()
      await refreshCurrentUser()
      setSuccess('MFA has been enabled. Use the email code at sign in.')
    } catch (err) {
      setError(err?.message || 'Failed to enable MFA.')
    } finally {
      setSavingMfa(false)
    }
  }

  const handleDisableMfa = async () => {
    setSavingMfa(true)
    setError('')
    setSuccess('')
    try {
      await disableMfa()
      await refreshCurrentUser()
      setSuccess('MFA has been disabled.')
    } catch (err) {
      setError(err?.message || 'Failed to disable MFA.')
    } finally {
      setSavingMfa(false)
    }
  }

  const sessionToken = sessionInfo.sessionToken || 'N/A'
  const isMfaEnabled = Boolean(user?.mfaEnabled)

  return (
    <PageTransition>
      <section className="profile-shell">
        <div className="profile-header">
          <div>
            <h2>Account Settings</h2>
            <p className="muted-text">Manage your identity and security settings in one place.</p>
          </div>

          <div className="profile-header__actions">
            <button type="button" className="ghost-button" onClick={handleDiscard}>
              Discard Changes
            </button>
            <button type="button" className="primary-button" onClick={handleSave}>
              Save Changes
            </button>
          </div>
        </div>

        {error ? <p className="error-text profile-save-banner">{error}</p> : null}
        {success ? <p className="success-text profile-save-banner">{success}</p> : null}

        <div className="profile-grid">
          <aside className="profile-sidebar panel">
            <div className="profile-avatar-card">
              <div className="profile-avatar">{avatarLabel}</div>
              <div>
                <h3>{form.fullName || user?.username || 'User'}</h3>
                <p className="muted-text">{form.email || 'No email available'}</p>
              </div>
            </div>

            <div className="profile-chip-row">
              <span className="profile-chip profile-chip--role">{roleLabel}</span>
              <span className="profile-chip">Active</span>
            </div>

            <div className="profile-summary">
              <div>
                <span>Role</span>
                <strong>{roleLabel}</strong>
              </div>
              <div>
                <span>Security Level</span>
                <strong>{securityLevel}</strong>
              </div>
              <div>
                <span>Username</span>
                <strong>{user?.username || 'N/A'}</strong>
              </div>
            </div>

            <div className="profile-card-list">
              <div className="profile-note-card">
                <h4>Session Info</h4>
                <div className="profile-session-list">
                  <div>
                    <span>Session Token</span>
                    <strong title={sessionToken}>{sessionToken}</strong>
                  </div>
                  <div>
                    <span>Login Time</span>
                    <strong>{formatDateTime(sessionInfo.loginTime)}</strong>
                  </div>
                  <div>
                    <span>Last Active</span>
                    <strong>{formatDateTime(sessionInfo.lastActiveAt)}</strong>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <main className="profile-main">
            <section className="panel profile-section">
              <div className="profile-section__title">
                <span className="section-label">Personal Information</span>
                <h3>Contact Details</h3>
              </div>

              <div className="profile-form-grid">
                <label className="profile-field">
                  <span>Full Name</span>
                  <input
                    value={form.fullName}
                    onChange={(event) => updateField('fullName', event.target.value)}
                  />
                </label>

                <label className="profile-field">
                  <span>Email Address</span>
                  <input value={form.email} onChange={(event) => updateField('email', event.target.value)} />
                </label>

                <label className="profile-field profile-field--full">
                  <span>Contact Number</span>
                  <div className="phone-input-wrap profile-phone-input">
                    <span className="phone-prefix">+63</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      value={formatMobileDisplay(form.phoneDigits)}
                      onChange={(event) => updateField('phoneDigits', normalizeDigits(event.target.value, 10))}
                      placeholder="9XX XXX XXXX"
                      title="Use 10 digits in 9XX XXX XXXX format"
                      required
                    />
                  </div>
                </label>
              </div>
            </section>

            <section className="panel profile-section">
              <div className="profile-section__title">
                <span className="section-label">Security Authentication</span>
                <h3>Change Password</h3>
              </div>

              <div className="profile-form-grid profile-form-grid--security">
                <label className="profile-field profile-field--full">
                  <span>Current Password</span>
                  <input
                    type="password"
                    value={form.currentPassword}
                    onChange={(event) => updateField('currentPassword', event.target.value)}
                  />
                </label>

                <label className="profile-field">
                  <span>New Password</span>
                  <input
                    type="password"
                    value={form.newPassword}
                    onChange={(event) => updateField('newPassword', event.target.value)}
                  />
                </label>

                <label className="profile-field">
                  <span>Confirm New Password</span>
                  <input
                    type="password"
                    value={form.confirmPassword}
                    onChange={(event) => updateField('confirmPassword', event.target.value)}
                  />
                </label>
              </div>

              <div className="profile-inline-card">
                <div>
                  <h4>Two-Factor Authentication</h4>
                  <p className="muted-text">
                    {isMfaEnabled
                      ? 'MFA is enabled. Sign in will require the email code.'
                      : 'Enable MFA to require an email verification code at sign in.'}
                  </p>
                </div>
                {isMfaEnabled ? (
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={handleDisableMfa}
                    disabled={savingMfa}
                  >
                    {savingMfa ? 'Updating...' : 'Disable MFA'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={handleEnableMfa}
                    disabled={savingMfa}
                  >
                    {savingMfa ? 'Updating...' : 'Enable MFA'}
                  </button>
                )}
              </div>
            </section>
          </main>
        </div>
      </section>
    </PageTransition>
  )
}

export default ProfilePage

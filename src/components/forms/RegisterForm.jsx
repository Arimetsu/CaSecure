import { useState } from 'react'
import Modal from '../common/Modal'

const PASSWORD_RULES = [
  { key: 'length', label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { key: 'uppercase', label: 'At least 1 uppercase letter', test: (value) => /[A-Z]/.test(value) },
  { key: 'lowercase', label: 'At least 1 lowercase letter', test: (value) => /[a-z]/.test(value) },
  { key: 'number', label: 'At least 1 number', test: (value) => /\d/.test(value) },
  { key: 'special', label: 'At least 1 special character', test: (value) => /[^A-Za-z0-9]/.test(value) },
]

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/

function RegisterForm({ onSubmit, loading, error }) {
  const toTitleCase = (value) => value
    .toLowerCase()
    .replace(/\b([a-z])/g, (match) => match.toUpperCase())

  const normalizeDigits = (value, maxLength) => value.replace(/\D/g, '').slice(0, maxLength)

  const formatMobileDisplay = (digits) => {
    const value = normalizeDigits(digits, 10)
    if (value.length <= 3) {
      return value
    }
    if (value.length <= 6) {
      return `${value.slice(0, 3)} ${value.slice(3)}`
    }
    return `${value.slice(0, 3)} ${value.slice(3, 6)} ${value.slice(6)}`
  }

  const buildFullAddress = ({ addressLine, barangay, city, province }) => [
    toTitleCase(addressLine.trim()),
    toTitleCase(barangay.trim()),
    toTitleCase(city.trim()),
    toTitleCase(province.trim()),
  ].filter(Boolean).join(', ')

  const formatPhilippineMobile = (digits) => {
    const value = normalizeDigits(digits, 10)
    if (!value) {
      return '+63'
    }
    if (value.length <= 3) {
      return `+63 ${value}`
    }
    if (value.length <= 6) {
      return `+63 ${value.slice(0, 3)} ${value.slice(3)}`
    }
    return `+63 ${value.slice(0, 3)} ${value.slice(3, 6)} ${value.slice(6)}`
  }

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    phoneDigits: '',
    addressLine: '',
    barangay: '',
    city: '',
    province: '',
    password: '',
    confirmPassword: '',
    mfaEnabled: false,
    acceptedPrivacy: false,
  })

  const [localError, setLocalError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [openConfirmModal, setOpenConfirmModal] = useState(false)
  const [confirmTruth, setConfirmTruth] = useState(false)

  const prepareSubmissionPayload = () => ({
    first_name: toTitleCase(form.firstName.trim()),
    last_name: toTitleCase(form.lastName.trim()),
    username: form.username.trim(),
    email: form.email.trim(),
    phone_number: `+63${form.phoneDigits}`,
    address: buildFullAddress(form),
    mfa_enabled: form.mfaEnabled,
    password: form.password,
  })

  const validateForm = () => {
    if (!form.username.trim()) {
      return 'Username is required.'
    }

    if (!USERNAME_PATTERN.test(form.username.trim())) {
      return 'Username can only contain letters, numbers, dots, underscores, and hyphens.'
    }

    if (form.password !== form.confirmPassword) {
      return 'Passwords do not match.'
    }

    if (!isStrongPassword(form.password)) {
      return 'Password must include uppercase, lowercase, number, special character, and be at least 8 characters.'
    }

    if (!/^9\d{9}$/.test(form.phoneDigits)) {
      return 'Contact number must be exactly 10 digits in the format 9XX XXX XXXX.'
    }

    const fullAddress = buildFullAddress(form)
    if (!fullAddress) {
      return 'Please complete your address details.'
    }

    if (!form.acceptedPrivacy) {
      return 'You must agree to the Data Privacy Notice before signing up.'
    }

    return ''
  }

  const isStrongPassword = (value) => {
    return PASSWORD_RULES.every((rule) => rule.test(value))
  }

  const passwordRuleState = PASSWORD_RULES.map((rule) => ({
    ...rule,
    satisfied: rule.test(form.password),
  }))

  const handleSubmit = (event) => {
    event.preventDefault()

    const validationError = validateForm()
    if (validationError) {
      setLocalError(validationError)
      return
    }

    setLocalError('')
    setConfirmTruth(false)
    setOpenConfirmModal(true)
  }

  const handleConfirmRegistration = () => {
    if (!confirmTruth) {
      setLocalError('Please confirm that your information is true before proceeding.')
      return
    }

    setLocalError('')
    setOpenConfirmModal(false)
    onSubmit(prepareSubmissionPayload())
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <div className="split-grid-two">
        <label>
          First Name
          <input
            type="text"
            value={form.firstName}
            onChange={(event) => setForm((prev) => ({ ...prev, firstName: toTitleCase(event.target.value) }))}
            required
          />
        </label>

        <label>
          Last Name
          <input
            type="text"
            value={form.lastName}
            onChange={(event) => setForm((prev) => ({ ...prev, lastName: toTitleCase(event.target.value) }))}
            required
          />
        </label>
      </div>

      <label>
        Username
        <input
          type="text"
          value={form.username}
          onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))}
          pattern="[a-zA-Z0-9._-]+"
          title="Use only letters, numbers, dots, underscores, and hyphens"
          autoComplete="username"
          required
        />
      </label>

      <label>
        Email
        <input
          type="email"
          value={form.email}
          onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
          required
        />
      </label>

      <label>
        Phone Number
        <div className="phone-input-wrap">
          <span className="phone-prefix">+63</span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={12}
            value={formatMobileDisplay(form.phoneDigits)}
            onChange={(event) => setForm((prev) => ({ ...prev, phoneDigits: normalizeDigits(event.target.value, 10) }))}
            placeholder="9XX XXX XXXX"
            title="Use 10 digits in 9XX XXX XXXX format"
            required
          />
        </div>
      </label>

      <div className="split-grid-two">
        <label>
          Address Line
          <input
            type="text"
            value={form.addressLine}
            onChange={(event) => setForm((prev) => ({ ...prev, addressLine: toTitleCase(event.target.value) }))}
            placeholder="Block 9 Lot 1"
            required
          />
        </label>

        <label>
          Barangay
          <input
            type="text"
            value={form.barangay}
            onChange={(event) => setForm((prev) => ({ ...prev, barangay: toTitleCase(event.target.value) }))}
            required
          />
        </label>
      </div>

      <div className="split-grid-two">
        <label>
          City
          <input
            type="text"
            value={form.city}
            onChange={(event) => setForm((prev) => ({ ...prev, city: toTitleCase(event.target.value) }))}
            required
          />
        </label>

        <label>
          Province
          <input
            type="text"
            value={form.province}
            onChange={(event) => setForm((prev) => ({ ...prev, province: toTitleCase(event.target.value) }))}
            required
          />
        </label>
      </div>

      <label>
        Password
        <div className="password-input-wrap">
          <input
            type={showPassword ? 'text' : 'password'}
            value={form.password}
            onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
            required
            minLength={8}
            placeholder="Create a strong password"
          />
          <button
            type="button"
            className="password-visibility-button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((prev) => !prev)}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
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
        Confirm Password
        <div className="password-input-wrap">
          <input
            type={showConfirmPassword ? 'text' : 'password'}
            value={form.confirmPassword}
            onChange={(event) => setForm((prev) => ({ ...prev, confirmPassword: event.target.value }))}
            required
            minLength={8}
          />
          <button
            type="button"
            className="password-visibility-button"
            aria-label={showConfirmPassword ? 'Hide password confirmation' : 'Show password confirmation'}
            onClick={() => setShowConfirmPassword((prev) => !prev)}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
              {showConfirmPassword ? <path d="M3 3l18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /> : null}
            </svg>
          </button>
        </div>
      </label>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={form.mfaEnabled}
          onChange={(event) => setForm((prev) => ({ ...prev, mfaEnabled: event.target.checked }))}
        />
        <span>Enable MFA via email code on every sign in</span>
      </label>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={form.acceptedPrivacy}
          onChange={(event) => setForm((prev) => ({ ...prev, acceptedPrivacy: event.target.checked }))}
          required
        />
        <span>I agree to the Data Privacy Notice. CaSecure will use my personal data for account creation, security verification, and case management.</span>
      </label>

      {localError ? <p className="error-text">{localError}</p> : null}
      {error ? <p className="error-text">{error}</p> : null}

      <button type="submit" className="primary-button" disabled={loading}>
        {loading ? 'Creating account...' : 'Create Account'}
      </button>

      <Modal title="Confirm Registration" open={openConfirmModal} onClose={() => setOpenConfirmModal(false)}>
        <div className="registration-confirmation-content">
          <p className="muted-text">Please review your details before proceeding.</p>

          <div className="registration-confirmation-grid">
            <p><strong>Name:</strong> {toTitleCase(form.firstName.trim())} {toTitleCase(form.lastName.trim())}</p>
            <p><strong>Username:</strong> {form.username.trim()}</p>
            <p><strong>Email:</strong> {form.email.trim()}</p>
            <p><strong>Phone:</strong> {formatPhilippineMobile(form.phoneDigits)}</p>
            <p><strong>Address:</strong> {buildFullAddress(form)}</p>
            <p><strong>MFA:</strong> {form.mfaEnabled ? 'Enabled' : 'Disabled'}</p>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={confirmTruth}
              onChange={(event) => setConfirmTruth(event.target.checked)}
            />
            <span>I confirm that all information I provided is true and correct.</span>
          </label>

          <div className="quick-actions">
            <button type="button" className="ghost-button" onClick={() => setOpenConfirmModal(false)}>
              Cancel
            </button>
            <button type="button" className="primary-button" onClick={handleConfirmRegistration}>
              Proceed with Sign Up
            </button>
          </div>
        </div>
      </Modal>
    </form>
  )
}

export default RegisterForm

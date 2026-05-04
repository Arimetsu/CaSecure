import { useState } from 'react'

function LoginForm({ onSubmit, loading, error, onForgotPassword }) {
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit(form)
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <label>
        Email or Username
        <input
          type="text"
          value={form.identifier}
          onChange={(event) => setForm((prev) => ({ ...prev, identifier: event.target.value }))}
          placeholder="Enter your email or username"
          required
        />
      </label>

      <label>
        Password
        <div className="password-input-wrap">
          <input
            type={showPassword ? 'text' : 'password'}
            value={form.password}
            onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
            placeholder="Enter your password"
            required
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
        <button type="button" className="forgot-password-link" onClick={onForgotPassword}>
          Forgot password?
        </button>
      </label>

      {error ? <p className="error-text">{error}</p> : null}
      <button type="submit" className="primary-button" disabled={loading}>
        {loading ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  )
}

export default LoginForm

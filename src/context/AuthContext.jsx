import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getMe, login as loginRequest, logout as logoutRequest, register as registerRequest, verifyMfa as verifyMfaRequest } from '../services/authService'
import { formatApiError, setAccessToken } from '../services/api'
import { getDefaultPathForRole, normalizeRole } from '../utils/roles'

const SESSION_KEY = 'casecure.session'
const MFA_KEY = 'casecure.mfa.pending'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mfaPending, setMfaPending] = useState(null)

  useEffect(() => {
    const storedSession = sessionStorage.getItem(SESSION_KEY)
    const storedMfa = sessionStorage.getItem(MFA_KEY)

    if (storedSession) {
      try {
        const parsed = JSON.parse(storedSession)
        setUser(parsed.user)
        setToken(parsed.token)
        setAccessToken(parsed.token)
      } catch {
        sessionStorage.removeItem(SESSION_KEY)
      }
    }

    if (storedMfa) {
      try {
        setMfaPending(JSON.parse(storedMfa))
      } catch {
        sessionStorage.removeItem(MFA_KEY)
      }
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    if (token && user) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token, user }))
      setAccessToken(token)
      return
    }

    setAccessToken(null)
    sessionStorage.removeItem(SESSION_KEY)
  }, [token, user])

  useEffect(() => {
    if (mfaPending) {
      sessionStorage.setItem(MFA_KEY, JSON.stringify(mfaPending))
      return
    }
    sessionStorage.removeItem(MFA_KEY)
  }, [mfaPending])

  const login = async (credentials) => {
    const response = await loginRequest(credentials)

    if (response?.requiresMfa) {
      setMfaPending({
        challengeToken: response.challengeToken,
        username: credentials.username,
      })
      return { requiresMfa: true }
    }

    const normalizedUser = {
      ...response.user,
      role: normalizeRole(response.user?.role),
      sessionInfo: response.sessionInfo || response.user?.sessionInfo || null,
    }

    setUser(normalizedUser)
    setToken(response.token)
    setMfaPending(null)
    return { requiresMfa: false, user: normalizedUser }
  }

  const register = async (payload) => {
    return registerRequest(payload)
  }

  const verifyMfa = async (otpCode) => {
    if (!mfaPending?.challengeToken) {
      throw new Error('No pending MFA challenge found.')
    }

    const response = await verifyMfaRequest({
      challengeToken: mfaPending.challengeToken,
      otpCode,
    })

    const normalizedUser = {
      ...response.user,
      role: normalizeRole(response.user?.role),
      sessionInfo: response.sessionInfo || response.user?.sessionInfo || null,
    }

    setUser(normalizedUser)
    setToken(response.token)
    setMfaPending(null)
    return response
  }

  const logout = async () => {
    try {
      await logoutRequest()
    } catch {
      // Keep local logout resilient even if API logout fails.
    }

    setUser(null)
    setToken(null)
    setMfaPending(null)
  }

  const refreshCurrentUser = async () => {
    try {
      const data = await getMe()
      const normalizedUser = {
        ...data,
        role: normalizeRole(data?.role),
        sessionInfo: data?.sessionInfo || null,
      }
      setUser(normalizedUser)
      return normalizedUser
    } catch (error) {
      throw new Error(formatApiError(error))
    }
  }

  const value = useMemo(() => ({
    user,
    token,
    loading,
    mfaPending,
    isAuthenticated: Boolean(user),
    login,
    register,
    verifyMfa,
    logout,
    refreshCurrentUser,
    getDefaultPath: () => getDefaultPathForRole(user?.role),
  }), [user, token, loading, mfaPending])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

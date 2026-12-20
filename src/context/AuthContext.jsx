import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { apiGet, apiPost, apiPut, apiDelete } from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    apiGet('/api/auth/me')
      .then((d) => { if (alive) setUser(d.user || null) })
      .catch(() => { if (alive) setUser(null) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  const login = useCallback(async (username, password) => {
    try {
      const d = await apiPost('/api/auth/login', { username: String(username).trim(), password })
      setUser(d.user); setError('')
      return true
    } catch (e) {
      if (e?.status === 403 && e?.needsVerification) {
        // Tandai agar halaman login menawarkan kirim ulang email verifikasi.
        setError(e.message || 'Akun Anda belum terverifikasi.')
        return 'needs-verification'
      }
      setError(e.message || 'Gagal login.')
      return false
    }
  }, [])

  const register = useCallback(async ({ name, username, password, email }) => {
    try {
      const d = await apiPost('/api/auth/register', { name, username, password, email })
      setError('')
      // Akun baru tidak auto-login — harus verifikasi email dulu.
      return { needsVerification: d.needsVerification !== false, message: d.message, warning: d.warning, email }
    } catch (e) {
      setError(e.message || 'Gagal membuat akun.')
      return null
    }
  }, [])

  const resendVerification = useCallback(async (username) => {
    const d = await apiPost('/api/auth/verify/resend', { username })
    return d
  }, [])

  const verifyEmailToken = useCallback(async (token) => {
    const d = await apiGet(`/api/auth/verify?token=${encodeURIComponent(token)}`)
    return d
  }, [])

  const forgotPassword = useCallback(async (identifier) => {
    const d = await apiPost('/api/auth/forgot-password', { identifier })
    return d
  }, [])

  const checkResetToken = useCallback(async (token) => {
    const d = await apiGet(`/api/auth/reset-password?token=${encodeURIComponent(token)}`)
    return d
  }, [])

  const resetPassword = useCallback(async ({ token, newPassword }) => {
    const d = await apiPost('/api/auth/reset-password', { token, newPassword })
    return d
  }, [])

  const logout = useCallback(async () => {
    try { await apiPost('/api/auth/logout', {}) } catch (_) {}
    setUser(null); setError('')
  }, [])

  const fetchUsers = useCallback(async () => {
    const d = await apiGet('/api/admin/users')
    return d.users || []
  }, [])

  const createUser = useCallback(async (payload) => {
    const d = await apiPost('/api/admin/users', payload)
    return d
  }, [])

  const deleteUser = useCallback(async (id) => {
    await apiDelete(`/api/admin/users/${id}`)
  }, [])

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    await apiPut('/api/admin/users/me/password', { currentPassword, newPassword })
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, resendVerification, verifyEmailToken, forgotPassword, checkResetToken, resetPassword, error, setError, fetchUsers, createUser, deleteUser, changePassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

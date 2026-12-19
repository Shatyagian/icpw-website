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
      setError(e.message || 'Gagal login.')
      return false
    }
  }, [])

  const register = useCallback(async ({ name, username, password }) => {
    try {
      const d = await apiPost('/api/auth/register', { name, username, password })
      setUser(d.user); setError('')
      return true
    } catch (e) {
      setError(e.message || 'Gagal membuat akun.')
      return false
    }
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
    return d.user
  }, [])

  const deleteUser = useCallback(async (id) => {
    await apiDelete(`/api/admin/users/${id}`)
  }, [])

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    await apiPut('/api/admin/users/me/password', { currentPassword, newPassword })
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, error, setError, fetchUsers, createUser, deleteUser, changePassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

import { createContext, useContext, useState } from 'react'

const AuthContext = createContext(null)
const DEMO_USER = { username: 'admin', password: 'icpw2026', name: 'Administrator ICPW', role: 'Admin' }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('icpw_user')) } catch (_) { return null }
  })
  const [error, setError] = useState('')

  const login = (username, password) => {
    if (username.trim() === DEMO_USER.username && password === DEMO_USER.password) {
      const u = { username: DEMO_USER.username, name: DEMO_USER.name, role: DEMO_USER.role }
      localStorage.setItem('icpw_user', JSON.stringify(u))
      setUser(u); setError('')
      return true
    }
    setError('Username atau password salah. Gunakan demo: admin / icpw2026')
    return false
  }

  const logout = () => { localStorage.removeItem('icpw_user'); setUser(null) }

  return <AuthContext.Provider value={{ user, login, logout, error }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

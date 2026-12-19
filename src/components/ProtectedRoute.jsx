import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="section center-section">
        <div className="container center-box">
          <h1>Memeriksa sesi admin…</h1>
          <p>Mohon tunggu sebentar.</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location, message: 'Silakan login terlebih dahulu untuk membuka halaman admin (menambah/mengedit berita).' }}
      />
    )
  }
  return children
}

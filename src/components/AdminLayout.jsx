import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Newspaper, Mail, LogOut, Home, Plus, ShieldCheck, History } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useNews } from '../context/NewsContext.jsx'

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { messages } = useNews()
  const navigate = useNavigate()

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-user">
          <div className="admin-avatar">{(user?.name || 'A').charAt(0)}</div>
          <div>
            <strong>{user?.name}</strong>
            <span>{user?.role} · @{user?.username}</span>
          </div>
        </div>
        <nav className="admin-nav">
          <NavLink to="/admin" end className={({ isActive }) => (isActive ? 'active' : '')}><LayoutDashboard size={18} /> Dashboard</NavLink>
          <NavLink to="/admin/berita" end className={({ isActive }) => (isActive ? 'active' : '')}><Newspaper size={18} /> Kelola Berita</NavLink>
          <NavLink to="/admin/berita/tambah" className={({ isActive }) => (isActive ? 'active' : '')}><Plus size={18} /> Tambah Berita</NavLink>
          <NavLink to="/admin/pesan" className={({ isActive }) => (isActive ? 'active' : '')}><Mail size={18} /> Pesan Masuk {messages.length > 0 && <span className="count-pill">{messages.length}</span>}</NavLink>
          <NavLink to="/admin/pengguna" className={({ isActive }) => (isActive ? 'active' : '')}><ShieldCheck size={18} /> Kelola Admin</NavLink>
          <NavLink to="/admin/riwayat" className={({ isActive }) => (isActive ? 'active' : '')}><History size={18} /> Riwayat Login</NavLink>
          <Link to="/" className="admin-nav-home"><Home size={18} /> Lihat Website</Link>
          <button className="admin-nav-logout" onClick={() => { logout(); navigate('/') }}><LogOut size={18} /> Keluar</button>
        </nav>
        <p className="admin-side-note">Data akun & berita tersimpan di server (API), bukan di browser.</p>
      </aside>
      <main className="admin-main"><Outlet /></main>
    </div>
  )
}

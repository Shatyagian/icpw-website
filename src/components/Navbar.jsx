import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, Shield, LogOut, LayoutDashboard, Loader2 } from 'lucide-react'
import Logo from './Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const links = [
  { to: '/', label: 'Beranda' },
  { to: '/tentang', label: 'Tentang Kami' },
  { to: '/berita', label: 'Berita' },
  { to: '/kegiatan', label: 'Kegiatan' },
  { to: '/kontak', label: 'Kontak' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); setOpen(false); navigate('/') }

  return (
    <header className="navbar">
      <div className="flag-strip" />
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)} aria-label="ICPW Beranda">
          <Logo />
        </Link>

        <nav className={`nav-links ${open ? 'open' : ''}`} aria-label="Navigasi utama">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              {l.label}
            </NavLink>
          ))}
          {loading ? (
            <span className="btn btn-outline-light btn-sm" aria-busy="true" aria-label="Memuat status login">
              <Loader2 size={16} className="spin" /> Memuat…
            </span>
          ) : user ? (
            <>
              <Link to="/admin" className="btn btn-gold btn-sm" onClick={() => setOpen(false)}>
                <LayoutDashboard size={16} /> Dashboard
              </Link>
              <button className="btn btn-outline-light btn-sm" onClick={handleLogout}>
                <LogOut size={16} /> Keluar
              </button>
            </>
          ) : (
            <Link to="/login" className="btn btn-red btn-sm" onClick={() => setOpen(false)}>
              <Shield size={16} /> Login Admin
            </Link>
          )}
        </nav>

        <button className="hamburger" onClick={() => setOpen(!open)} aria-label="Buka menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  )
}

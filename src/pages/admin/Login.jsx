import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shield, User, Lock, LogIn, AlertCircle, Eye, EyeOff } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function Login() {
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('icpw2026')
  const [show, setShow] = useState(false)
  const { login, error, user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => { if (user) navigate('/admin', { replace: true }) }, [user, navigate])

  const submit = (e) => {
    e.preventDefault()
    if (login(username, password)) navigate('/admin')
  }

  return (
    <section className="login-section">
      <div className="login-card">
        <Logo />
        <div className="login-head">
          <span className="feature-icon"><Shield /></span>
          <h1>Login Admin ICPW</h1>
          <p>Masuk ke dashboard untuk mengelola berita & pesan masyarakat.</p>
        </div>
        {error && <p className="alert error"><AlertCircle size={16} /> {error}</p>}
        <form onSubmit={submit} className="login-form">
          <label>Username
            <span className="input-icon"><User size={17} /><input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required /></span>
          </label>
          <label>Password
            <span className="input-icon"><Lock size={17} /><input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
              <button type="button" className="eye-btn" onClick={() => setShow(!show)} aria-label="Tampilkan sandi">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </span>
          </label>
          <button className="btn btn-red btn-block" type="submit"><LogIn size={18} /> Masuk Dashboard</button>
        </form>
        <p className="demo-note">Akun demo — Username: <code>admin</code> · Password: <code>icpw2026</code><br />Mode demo client-side (localStorage), bukan untuk produksi.</p>
      </div>
    </section>
  )
}

import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, User, Lock, UserPlus, AlertCircle, Eye, EyeOff, IdCard } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function Register() {
  const [form, setForm] = useState({ name: '', username: '', password: '', confirm: '' })
  const [show, setShow] = useState(false)
  const [localError, setLocalError] = useState('')
  const [busy, setBusy] = useState(false)
  const { register, error, setError, user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => { if (user) navigate('/admin', { replace: true }) }, [user, navigate])

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setLocalError(''); setError('') }

  const submit = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) { setLocalError('Password minimal 8 karakter.'); return }
    if (form.password !== form.confirm) { setLocalError('Konfirmasi password tidak cocok.'); return }
    setBusy(true)
    const ok = await register({ name: form.name, username: form.username, password: form.password })
    setBusy(false)
    if (ok) navigate('/admin', { replace: true })
  }

  return (
    <section className="login-section">
      <div className="login-card">
        <Logo />
        <div className="login-head">
          <span className="feature-icon"><ShieldCheck /></span>
          <h1>Buat Akun Admin</h1>
          <p>Buat login & password Anda sendiri untuk mengelola berita ICPW.</p>
        </div>
        {(localError || error) && <p className="alert error"><AlertCircle size={16} /> {localError || error}</p>}
        <form onSubmit={submit} className="login-form">
          <label>Nama Lengkap
            <span className="input-icon"><IdCard size={17} /><input value={form.name} onChange={set('name')} autoComplete="name" placeholder="Nama Anda" required autoFocus /></span>
          </label>
          <label>Username (untuk login)
            <span className="input-icon"><User size={17} /><input value={form.username} onChange={set('username')} autoComplete="username" placeholder="mis. budi_redaksi" required /></span>
            <small className="field-hint">Minimal 4 karakter: huruf, angka, titik, underscore, atau strip.</small>
          </label>
          <label>Password baru
            <span className="input-icon"><Lock size={17} /><input type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete="new-password" placeholder="Minimal 8 karakter" required />
              <button type="button" className="eye-btn" onClick={() => setShow(!show)} aria-label="Tampilkan sandi">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </span>
          </label>
          <label>Konfirmasi password
            <input type={show ? 'text' : 'password'} value={form.confirm} onChange={set('confirm')} autoComplete="new-password" placeholder="Ulangi password baru" required />
          </label>
          <button className="btn btn-red btn-block" type="submit" disabled={busy}><UserPlus size={18} /> {busy ? 'Membuat akun…' : 'Buat Akun & Masuk'}</button>
        </form>
        <p className="auth-switch">Sudah punya akun? <Link to="/login">Login di sini</Link></p>
        <p className="demo-note">Password disimpan ter-hash di server — tidak disimpan di browser. Gunakan password yang kuat dan jangan dibagikan.</p>
      </div>
    </section>
  )
}

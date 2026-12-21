import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, User, Lock, UserPlus, AlertCircle, Eye, EyeOff, IdCard, Mail, CheckCircle2, Send } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import AsyncButton from '../../components/AsyncButton.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function Register() {
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '', confirm: '' })
  const [show, setShow] = useState(false)
  const [localError, setLocalError] = useState('')
  const [done, setDone] = useState(null) // { message, warning } setelah akun dibuat
  const [resendMsg, setResendMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [resending, setResending] = useState(false)
  const { register, resendVerification, error, setError } = useAuth()
  const navigate = useNavigate()

  useEffect(() => { setError('') }, []) // eslint-disable-line

  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setLocalError(''); setError(''); setResendMsg('') }

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (form.password.length < 8) { setLocalError('Password minimal 8 karakter.'); return }
    if (form.password !== form.confirm) { setLocalError('Konfirmasi password tidak cocok.'); return }
    setBusy(true)
    try {
      const result = await register({ name: form.name, username: form.username, email: form.email, password: form.password })
      if (result) setDone(result)
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    if (resending) return
    setResending(true); setResendMsg(''); setError('')
    try {
      const d = await resendVerification(form.username)
      setResendMsg(d?.message || 'Email verifikasi telah dikirim ulang.')
    } catch (e) {
      setError(e.message || 'Gagal mengirim ulang email.')
    }
    setResending(false)
  }

  if (done) {
    return (
      <section className="login-section">
        <div className="login-card">
          <Logo />
          <div className="login-head">
            <span className="feature-icon"><Mail /></span>
            <h1>Cek Email Anda</h1>
            <p>{done.message || 'Akun berhasil dibuat. Buka tautan verifikasi yang kami kirim ke email Anda sebelum login.'}</p>
          </div>
          {done.warning && <p className="alert error"><AlertCircle size={16} /> {done.warning}</p>}
          {resendMsg && <p className="alert success"><CheckCircle2 size={16} /> {resendMsg}</p>}
          <div className="verify-actions">
            <AsyncButton type="button" className="btn-outline btn-block" onClick={resend} busy={resending} loadingLabel="Mengirim…" icon={<Send size={16} />}>Kirim Ulang Email Verifikasi</AsyncButton>
            <button className="btn btn-red btn-block" onClick={() => navigate('/login', { state: { message: 'Akun sudah dibuat — verifikasi email Anda dulu sebelum login.' } })}>
              Ke Halaman Login
            </button>
          </div>
          <p className="demo-note">Tautan verifikasi berlaku <strong>48 jam</strong>. Cek juga folder <strong>spam/promosi</strong> bila email tidak muncul di kotak masuk.</p>
        </div>
      </section>
    )
  }

  return (
    <section className="login-section">
      <div className="login-card">
        <Logo />
        <div className="login-head">
          <span className="feature-icon"><ShieldCheck /></span>
          <h1>Buat Akun Admin</h1>
          <p>Buat login & password Anda sendiri untuk mengelola berita ICPW. Email harus diverifikasi sebelum bisa masuk.</p>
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
          <label>Email (untuk verifikasi)
            <span className="input-icon"><Mail size={17} /><input type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="nama@email.com" required /></span>
            <small className="field-hint">Tautan verifikasi akan dikirim ke email ini.</small>
          </label>
          <label>Password baru
            <span className="input-icon"><Lock size={17} /><input type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} autoComplete="new-password" placeholder="Minimal 8 karakter" required />
              <button type="button" className="eye-btn" onClick={() => setShow(!show)} aria-label="Tampilkan sandi">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </span>
          </label>
          <label>Konfirmasi password
            <input type={show ? 'text' : 'password'} value={form.confirm} onChange={set('confirm')} autoComplete="new-password" placeholder="Ulangi password baru" required />
          </label>
          <AsyncButton type="submit" className="btn-red btn-block" busy={busy} loadingLabel="Membuat akun…" icon={<UserPlus size={18} />}>Buat Akun</AsyncButton>
        </form>
        <p className="auth-switch">Sudah punya akun? <Link to="/login">Login di sini</Link></p>
        <p className="demo-note">Password disimpan ter-hash di server — tidak disimpan di browser. Gunakan password yang kuat dan jangan dibagikan.</p>
      </div>
    </section>
  )
}

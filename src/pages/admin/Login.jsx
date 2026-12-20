import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Shield, User, Lock, LogIn, AlertCircle, Eye, EyeOff, Info, Send, CheckCircle2 } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [needsVerification, setNeedsVerification] = useState(false)
  const [resendMsg, setResendMsg] = useState('')
  const [resending, setResending] = useState(false)
  const { login, resendVerification, error, setError, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/admin'
  const notice = location.state?.message || ''

  useEffect(() => { if (user) navigate(from, { replace: true }) }, [user, from, navigate])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setNeedsVerification(false); setResendMsg('')
    const ok = await login(username, password)
    setBusy(false)
    if (ok === 'needs-verification') setNeedsVerification(true)
    else if (ok) navigate(from, { replace: true })
  }

  const resend = async () => {
    setResending(true); setResendMsg(''); setError('')
    try {
      const d = await resendVerification(username)
      setResendMsg(d?.message || 'Email verifikasi telah dikirim ulang.')
    } catch (e) {
      setError(e.message || 'Gagal mengirim ulang email.')
    }
    setResending(false)
  }

  return (
    <section className="login-section">
      <div className="login-card">
        <Logo />
        <div className="login-head">
          <span className="feature-icon"><Shield /></span>
          <h1>Login Admin ICPW</h1>
          <p>Masuk untuk menambah, mengedit, dan mengelola berita.</p>
        </div>
        {notice && <p className="alert info"><Info size={16} /> {notice}</p>}
        {error && <p className="alert error"><AlertCircle size={16} /> {error}</p>}
        {needsVerification && !error && (
          <div className="alert error"><AlertCircle size={16} /> Akun Anda belum terverifikasi.</div>
        )}
        {resendMsg && <p className="alert success"><CheckCircle2 size={16} /> {resendMsg}</p>}
        <form onSubmit={submit} className="login-form">
          <label>Username
            <span className="input-icon"><User size={17} /><input value={username} onChange={(e) => { setUsername(e.target.value); setError('') }} autoComplete="username" required autoFocus /></span>
          </label>
          <label>Password
            <span className="input-icon"><Lock size={17} /><input type={show ? 'text' : 'password'} value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} autoComplete="current-password" required />
              <button type="button" className="eye-btn" onClick={() => setShow(!show)} aria-label="Tampilkan sandi">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </span>
          </label>
          <button className="btn btn-red btn-block" type="submit" disabled={busy}><LogIn size={18} /> {busy ? 'Memproses…' : 'Masuk Dashboard'}</button>
        </form>
        <p className="auth-switch"><Link to="/lupa-password">Lupa password?</Link></p>
        {(needsVerification || resendMsg) && (
          <button className="btn btn-outline btn-block" style={{ marginTop: 12 }} onClick={resend} disabled={resending || !username.trim()}>
            <Send size={16} /> {resending ? 'Mengirim…' : 'Kirim Ulang Email Verifikasi'}
          </button>
        )}
        <p className="demo-note">
          Data akun disimpan di server (ter-hash), bukan di browser. Lupa password? Gunakan tautan di atas — tautan reset dikirim ke email terdaftar.
        </p>
        <p className="auth-switch">Belum punya akun admin? <Link to="/register">Buat akun admin</Link></p>
      </div>
    </section>
  )
}

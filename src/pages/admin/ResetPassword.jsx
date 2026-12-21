import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { KeyRound, Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, ShieldAlert, Send } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import AsyncButton from '../../components/AsyncButton.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const { checkResetToken, resetPassword, setError } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState('checking') // checking | form | invalid | expired | error
  const [message, setMessage] = useState('')
  const [account, setAccount] = useState(null) // { username, name }
  const [pw, setPw] = useState({ newPassword: '', confirm: '' })
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const started = useRef(false)

  useEffect(() => { setError('') }, []) // eslint-disable-line

  useEffect(() => {
    if (started.current) return
    started.current = true
    if (!token) { setState('invalid'); setMessage('Tautan reset tidak lengkap — token tidak ditemukan.'); return }
    checkResetToken(token)
      .then((d) => { setAccount({ username: d.username, name: d.name }); setState('form') })
      .catch((e) => {
        if (e?.expired) { setState('expired'); setMessage(e.message || 'Tautan reset sudah kedaluwarsa.') }
        else { setState('invalid'); setMessage(e.message || 'Tautan reset tidak valid.') }
      })
  }, [token, checkResetToken])

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setError('')
    if (pw.newPassword.length < 8) { setMessage('Password baru minimal 8 karakter.'); return }
    if (pw.newPassword !== pw.confirm) { setMessage('Konfirmasi password tidak cocok.'); return }
    setBusy(true); setMessage('')
    try {
      const d = await resetPassword({ token, newPassword: pw.newPassword })
      setState('error') // pakai sebagai state sukses
      setMessage(d?.message || 'Password berhasil diubah.')
    } catch (err) {
      setMessage(err.message || 'Gagal mengubah password.')
    } finally {
      setBusy(false)
    }
  }

  const goLogin = (msg) => navigate('/login', { state: { message: msg } })

  return (
    <section className="login-section">
      <div className="login-card">
        <Logo />
        {state === 'checking' && (
          <div className="login-head">
            <span className="feature-icon"><Loader2 className="spin" /></span>
            <h1>Memeriksa Tautan…</h1>
            <p>Sedang memvalidasi tautan reset password Anda.</p>
          </div>
        )}
        {state === 'error' && (
          <div className="login-head">
            <span className="feature-icon"><CheckCircle2 /></span>
            <h1>Password Berhasil Diubah</h1>
            <p>{message}</p>
            <div className="verify-actions">
              <button className="btn btn-red btn-block" onClick={() => goLogin('Password berhasil diubah — silakan login dengan password baru Anda.')}><KeyRound size={18} /> Login Sekarang</button>
            </div>
          </div>
        )}
        {state === 'form' && (
          <>
            <div className="login-head">
              <span className="feature-icon"><KeyRound /></span>
              <h1>Password Baru</h1>
              <p>Akun: <strong>{account?.name}</strong> (@{account?.username})</p>
            </div>
            {message && <p className="alert error"><AlertCircle size={16} /> {message}</p>}
            <form onSubmit={submit} className="login-form">
              <label>Password baru (min. 8 karakter)
                <span className="input-icon"><Lock size={17} /><input type={show ? 'text' : 'password'} value={pw.newPassword} onChange={(e) => { setPw({ ...pw, newPassword: e.target.value }); setMessage('') }} autoComplete="new-password" placeholder="Password baru" required autoFocus />
                  <button type="button" className="eye-btn" onClick={() => setShow(!show)} aria-label="Tampilkan sandi">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </span>
              </label>
              <label>Konfirmasi password baru
                <input type={show ? 'text' : 'password'} value={pw.confirm} onChange={(e) => { setPw({ ...pw, confirm: e.target.value }); setMessage('') }} autoComplete="new-password" placeholder="Ulangi password baru" required />
              </label>
              <AsyncButton type="submit" className="btn-red btn-block" busy={busy} loadingLabel="Menyimpan…" icon={<KeyRound size={18} />}>Simpan Password Baru</AsyncButton>
            </form>
            <p className="demo-note">Setelah disimpan, semua sesi login Anda dicabut dan Anda perlu login ulang di semua perangkat.</p>
          </>
        )}
        {state === 'invalid' && (
          <div className="login-head">
            <span className="feature-icon"><ShieldAlert /></span>
            <h1>Tautan Tidak Valid</h1>
            <p>{message}</p>
            <div className="verify-actions">
              <Link to="/lupa-password" className="btn btn-red btn-block"><Send size={16} /> Minta Tautan Reset Baru</Link>
              <Link to="/login" className="btn btn-outline btn-block">Kembali ke Login</Link>
            </div>
          </div>
        )}
        {state === 'expired' && (
          <div className="login-head">
            <span className="feature-icon"><ShieldAlert /></span>
            <h1>Tautan Kedaluwarsa</h1>
            <p>{message}</p>
            <div className="verify-actions">
              <Link to="/lupa-password" className="btn btn-red btn-block"><Send size={16} /> Minta Tautan Reset Baru</Link>
              <Link to="/login" className="btn btn-outline btn-block">Kembali ke Login</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

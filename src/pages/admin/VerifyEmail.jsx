import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { MailCheck, MailX, Loader2, LogIn, ShieldCheck, Send } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import AsyncButton from '../../components/AsyncButton.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function VerifyEmail() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const { verifyEmailToken, resendVerification, setError } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState('checking') // checking | ok | invalid | expired | error
  const [message, setMessage] = useState('')
  const [username, setUsername] = useState('')
  const [busy, setBusy] = useState(false)
  const started = useRef(false)

  useEffect(() => { setError('') }, []) // eslint-disable-line

  useEffect(() => {
    if (started.current) return
    started.current = true
    if (!token) { setState('invalid'); setMessage('Tautan verifikasi tidak lengkap — token tidak ditemukan.'); return }
    verifyEmailToken(token)
      .then((d) => {
        if (d?.user?.username) setUsername(d.user.username)
        setState('ok')
        setMessage('Email Anda berhasil diverifikasi! Akun admin sekarang aktif dan siap digunakan.')
      })
      .catch((e) => {
        if (e?.expired) {
          setState('expired')
          setMessage(e.message || 'Tautan verifikasi sudah kedaluwarsa.')
        } else {
          setState('invalid')
          setMessage(e.message || 'Tautan verifikasi tidak valid.')
        }
      })
  }, [token, verifyEmailToken])

  const goLogin = () => navigate('/login', {
    state: { message: state === 'ok' ? 'Email terverifikasi — silakan login dengan akun Anda.' : undefined },
  })

  const resend = async () => {
    if (!username || busy) return
    setBusy(true); setError('')
    try {
      const d = await resendVerification(username)
      setMessage(d?.message || 'Email verifikasi telah dikirim ulang.')
    } catch (e) {
      setMessage(e.message || 'Gagal mengirim ulang email.')
    }
    setBusy(false)
  }

  return (
    <section className="login-section">
      <div className="login-card">
        <Logo />
        {state === 'checking' && (
          <div className="login-head">
            <span className="feature-icon"><Loader2 className="spin" /></span>
            <h1>Memverifikasi…</h1>
            <p>Sedang memeriksa tautan verifikasi Anda.</p>
          </div>
        )}
        {state === 'ok' && (
          <div className="login-head">
            <span className="feature-icon"><MailCheck /></span>
            <h1>Verifikasi Berhasil</h1>
            <p>{message}</p>
            <div className="verify-actions">
              <button className="btn btn-red btn-block" onClick={goLogin}><LogIn size={18} /> Masuk Sekarang</button>
            </div>
          </div>
        )}
        {state === 'invalid' && (
          <div className="login-head">
            <span className="feature-icon"><MailX /></span>
            <h1>Tautan Tidak Valid</h1>
            <p>{message}</p>
            <div className="verify-actions">
              <Link to="/login" className="btn btn-outline btn-block"><ShieldCheck size={16} /> Ke Halaman Login</Link>
            </div>
            <p className="demo-note">Tautan mungkin sudah pernah dipakai atau salah salin. Buka ulang email verifikasi terbaru, atau minta kirim ulang dari halaman login.</p>
          </div>
        )}
        {state === 'expired' && (
          <div className="login-head">
            <span className="feature-icon"><MailX /></span>
            <h1>Tautan Kedaluwarsa</h1>
            <p>{message}</p>
            {username && (
              <div className="verify-actions">
                <AsyncButton type="button" className="btn-red btn-block" onClick={resend} busy={busy} loadingLabel="Mengirim…" icon={<Send size={16} />}>Kirim Ulang Email Verifikasi</AsyncButton>
              </div>
            )}
            <p className="demo-note">Username Anda: <strong>{username || '-'}</strong>. Tautan baru berlaku 48 jam ke depan.</p>
          </div>
        )}
      </div>
    </section>
  )
}

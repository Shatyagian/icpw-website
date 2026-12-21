import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { KeyRound, Send, AlertCircle, CheckCircle2, User, Mail, ArrowLeft } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import AsyncButton from '../../components/AsyncButton.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

export default function ForgotPassword() {
  const [identifier, setIdentifier] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setErrorLocal] = useState('')
  const { forgotPassword, setError } = useAuth()

  useEffect(() => { setError('') }, []) // eslint-disable-line

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true); setErrorLocal(''); setError('')
    try {
      await forgotPassword(identifier)
      setDone(true)
    } catch (err) {
      setErrorLocal(err.message || 'Gagal mengirim email reset.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="login-section">
      <div className="login-card">
        <Logo />
        {done ? (
          <div className="login-head">
            <span className="feature-icon"><CheckCircle2 /></span>
            <h1>Cek Email Anda</h1>
            <p>Jika akun tersebut terdaftar, tautan untuk membuat password baru telah dikirim ke email terdaftar Anda (cek juga folder spam). Tautan berlaku <strong>1 jam</strong>.</p>
            <div className="verify-actions">
              <Link to="/login" className="btn btn-red btn-block"><ArrowLeft size={16} /> Kembali ke Login</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="login-head">
              <span className="feature-icon"><KeyRound /></span>
              <h1>Lupa Password</h1>
              <p>Masukkan username atau email akun admin Anda — kami kirim tautan untuk membuat password baru.</p>
            </div>
            {error && <p className="alert error"><AlertCircle size={16} /> {error}</p>}
            <form onSubmit={submit} className="login-form">
              <label>Username atau Email
                <span className="input-icon"><Mail size={17} /><input value={identifier} onChange={(e) => { setIdentifier(e.target.value); setErrorLocal(''); setError('') }} placeholder="mis. budi_redaksi / nama@email.com" required autoFocus /></span>
              </label>
              <AsyncButton type="submit" className="btn-red btn-block" busy={busy} loadingLabel="Mengirim…" icon={<Send size={18} />}>Kirim Tautan Reset</AsyncButton>
            </form>
            <p className="auth-switch"><Link to="/login"><ArrowLeft size={14} /> Kembali ke halaman login</Link></p>
            <p className="demo-note">Untuk keamanan, sistem tidak menampilkan apakah sebuah akun terdaftar atau tidak. Email reset hanya dikirim ke alamat yang sudah terverifikasi.</p>
          </>
        )}
      </div>
    </section>
  )
}

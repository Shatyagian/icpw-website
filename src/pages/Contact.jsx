import { useState } from 'react'
import { Mail, Phone, MapPin, Shield, Send, CheckCircle2 } from 'lucide-react'
import { useNews } from '../context/NewsContext.jsx'

export default function Contact() {
  const { addMessage } = useNews()
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.subject.trim() || !form.message.trim()) {
      setError('Mohon lengkapi semua kolom formulir.'); return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setError('Format email belum valid.'); return }
    try {
      await addMessage(form)
      setSent(true); setError('')
      setForm({ name: '', email: '', subject: '', message: '' })
      setTimeout(() => setSent(false), 5000)
    } catch (err) {
      setError(err.message || 'Gagal mengirim pesan. Coba lagi nanti.')
    }
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow light"><Mail size={14} /> Kontak</span>
          <h1>Hubungi ICPW</h1>
          <p>Sampaikan laporan, aspirasi, atau pertanyaan. Setiap pesan akan dibaca dan ditindaklanjuti oleh sekretariat.</p>
        </div>
      </section>

      <section className="section">
        <div className="container contact-grid">
          <div className="contact-info">
            <div className="info-row"><span className="feature-icon sm"><MapPin /></span><div><strong>Alamat Sekretariat</strong><p>Jl. Bhayangkara Raya No. 88,<br />Jakarta Selatan, DKI Jakarta</p></div></div>
            <div className="info-row"><span className="feature-icon sm"><Mail /></span><div><strong>Email</strong><p>sekretariat@icpw.or.id<br />redaksi@icpw.or.id</p></div></div>
            <div className="info-row"><span className="feature-icon sm"><Phone /></span><div><strong>Telepon</strong><p>(021) 7200-110<br />Senin–Jumat, 09.00–16.00 WIB</p></div></div>
            <div className="info-row emergency">
              <span className="feature-icon sm red"><Shield /></span>
              <div><strong>Keadaan Darurat?</strong><p>Hubungi layanan darurat Polri <strong>110</strong> (gratis, 24 jam) atau kantor polisi terdekat.</p></div>
            </div>
          </div>

          <form className="form-card" onSubmit={submit} noValidate>
            <h2>Kirim Pesan</h2>
            {sent && <p className="alert success"><CheckCircle2 size={17} /> Terima kasih! Pesan Anda terkirim dan masuk ke dashboard admin ICPW.</p>}
            {error && <p className="alert error">{error}</p>}
            <label>Nama Lengkap *
              <input value={form.name} onChange={set('name')} placeholder="Nama Anda" required />
            </label>
            <label>Alamat Email *
              <input type="email" value={form.email} onChange={set('email')} placeholder="nama@email.com" required />
            </label>
            <label>Subjek *
              <input value={form.subject} onChange={set('subject')} placeholder="Contoh: Laporan pelayanan / Info keanggotaan" required />
            </label>
            <label>Isi Pesan *
              <textarea rows={6} value={form.message} onChange={set('message')} placeholder="Tuliskan pesan Anda secara jelas dan berdasar fakta…" required />
            </label>
            <button className="btn btn-red" type="submit"><Send size={17} /> Kirim Pesan</button>
          </form>
        </div>
      </section>
    </>
  )
}

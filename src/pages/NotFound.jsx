import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'

export default function NotFound() {
  return (
    <section className="section center-section">
      <div className="container center-box">
        <ShieldAlert size={56} className="notfound-icon" />
        <h1>404 — Halaman Tidak Ditemukan</h1>
        <p>Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan.</p>
        <Link to="/" className="btn btn-navy">Kembali ke Beranda</Link>
      </div>
    </section>
  )
}

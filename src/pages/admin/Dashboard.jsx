import { Link } from 'react-router-dom'
import { Newspaper, FileEdit, Mail, Star, Plus, Eye, RefreshCcw } from 'lucide-react'
import { useNews } from '../../context/NewsContext.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatDate } from '../../components/NewsCard.jsx'

export default function Dashboard() {
  const { news, messages, resetData } = useNews()
  const { user } = useAuth()
  const published = news.filter((n) => n.status === 'published')
  const drafts = news.filter((n) => n.status === 'draft')
  const featured = news.filter((n) => n.featured)
  const recent = [...news].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)

  const stats = [
    { icon: <Newspaper />, label: 'Berita Terbit', value: published.length },
    { icon: <FileEdit />, label: 'Draft', value: drafts.length },
    { icon: <Star />, label: 'Unggulan', value: featured.length },
    { icon: <Mail />, label: 'Pesan Masuk', value: messages.length },
  ]

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Dashboard</h1>
          <p>Selamat datang, <strong>{user?.name}</strong>. Berikut ringkasan portal ICPW.</p>
        </div>
        <div className="admin-head-actions">
          <button className="btn btn-outline btn-sm" onClick={async () => { if (confirm('Kembalikan data ke contoh awal? Berita & pesan Anda saat ini akan tertimpa.')) { try { await resetData() } catch (e) { alert(e.message) } } }}>
            <RefreshCcw size={15} /> Reset Data Demo
          </button>
          <Link to="/admin/berita/tambah" className="btn btn-red btn-sm"><Plus size={16} /> Tambah Berita</Link>
        </div>
      </div>

      <div className="stats-cards">
        {stats.map((s, i) => (
          <div className="stat-card" key={i}>
            <span className="feature-icon sm">{s.icon}</span>
            <div><strong>{s.value}</strong><span>{s.label}</span></div>
          </div>
        ))}
      </div>

      <div className="admin-grid-2">
        <section className="panel">
          <div className="panel-head"><h2>Berita Terbaru</h2><Link to="/admin/berita" className="read-more">Kelola <Eye size={15} /></Link></div>
          <ul className="mini-list">
            {recent.map((n) => (
              <li key={n.id}>
                <img src={n.image} alt="" onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=400&auto=format&fit=crop' }} />
                <div>
                  <strong>{n.title}</strong>
                  <span>{formatDate(n.date)} · {n.category} · <em>{n.status === 'published' ? 'Terbit' : 'Draft'}</em></span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <div className="panel-head"><h2>Pesan Terakhir</h2><Link to="/admin/pesan" className="read-more">Lihat Semua <Mail size={15} /></Link></div>
          {messages.length ? (
            <ul className="mini-list">
              {messages.slice(0, 5).map((m) => (
                <li key={m.id}>
                  <div className="mini-avatar">{m.name.charAt(0).toUpperCase()}</div>
                  <div><strong>{m.subject}</strong><span>dari {m.name} · {new Date(m.date).toLocaleDateString('id-ID')}</span></div>
                </li>
              ))}
            </ul>
          ) : <p className="panel-empty">Belum ada pesan masuk.</p>}
        </section>
      </div>

      <section className="panel hint-panel">
        <h2>Cara Mengisi Berita</h2>
        <ol>
          <li>Klik <strong>Tambah Berita</strong> atau menu <em>Tambah Berita</em> di sidebar.</li>
          <li>Isi judul, kategori (<strong>Berita Utama / Kegiatan / Opini</strong>), ringkasan, isi berita, penulis, tanggal, dan URL gambar.</li>
          <li>Pilih status <strong>Terbit</strong> agar tampil di website, atau <strong>Draft</strong> untuk disimpan dulu. Centang “Berita Unggulan” bila ingin ditampilkan menonjol di beranda.</li>
          <li>Gunakan menu <strong>Kelola Berita</strong> untuk mengubah atau menghapus berita kapan saja.</li>
        </ol>
      </section>
    </>
  )
}

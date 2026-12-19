import { Camera, CalendarDays, MapPin } from 'lucide-react'
import { useNews } from '../context/NewsContext.jsx'
import NewsCard, { formatDate } from '../components/NewsCard.jsx'

const agenda = [
  { judul: 'Rapat Koordinasi Koresponden Daerah', tanggal: '2026-12-05', tempat: 'Jakarta (Hybrid)', desc: 'Sinkronisasi program pemantauan dan standar pelaporan daerah triwulan IV.' },
  { judul: 'Sosialisasi Layanan 110 & Pengaduan Warga', tanggal: '2026-12-12', tempat: 'Surabaya, Jawa Timur', desc: 'Edukasi warga mengenai layanan darurat dan jalur pengaduan kepolisian.' },
  { judul: 'Pelatihan Jurnalisme Warga Angkatan II', tanggal: '2027-01-18', tempat: 'Makassar, Sulawesi Selatan', desc: 'Pembekalan verifikasi informasi dan etika publikasi bagi koresponden baru.' },
]

const gallery = [
  { src: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=1000&auto=format&fit=crop', cap: 'Peluncuran resmi ICPW di Jakarta' },
  { src: 'https://images.unsplash.com/photo-1568992687947-868a62a9f521?q=80&w=1000&auto=format&fit=crop', cap: 'Kunjungan kerja & diskusi terbuka' },
  { src: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?q=80&w=1000&auto=format&fit=crop', cap: 'Pelatihan jurnalisme warga' },
  { src: 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?q=80&w=1000&auto=format&fit=crop', cap: 'Semangat kebangsaan & Hari Pahlawan' },
  { src: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=1000&auto=format&fit=crop', cap: 'Redaksi portal berita ICPW' },
  { src: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?q=80&w=1000&auto=format&fit=crop', cap: 'Sosialisasi ke permukiman warga' },
]

export default function Activities() {
  const { news } = useNews()
  const kegiatan = news.filter((n) => n.status === 'published' && n.category === 'Kegiatan')

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow light"><Camera size={14} /> Kegiatan & Galeri</span>
          <h1>Jejak Langkah di Lapangan</h1>
          <p>Dokumentasi kegiatan pemantauan, sosialisasi, dan pengabdian ICPW di berbagai daerah Indonesia.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="section-eyebrow">Agenda Mendatang</span>
            <h2>Agenda Kegiatan Terdekat</h2>
          </div>
          <div className="agenda-list">
            {agenda.map((a, i) => (
              <article className="agenda-item" key={i}>
                <div className="agenda-date">
                  <strong>{new Date(a.tanggal).getDate()}</strong>
                  <span>{new Date(a.tanggal).toLocaleDateString('id-ID', { month: 'short' })}</span>
                </div>
                <div>
                  <h3>{a.judul}</h3>
                  <p className="agenda-meta"><CalendarDays size={14} /> {formatDate(a.tanggal)} · <MapPin size={14} /> {a.tempat}</p>
                  <p>{a.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <span className="section-eyebrow">Berita Kegiatan</span>
            <h2>Liputan Kegiatan Terbaru</h2>
          </div>
          {kegiatan.length ? (
            <div className="grid-3">{kegiatan.map((n) => <NewsCard key={n.id} item={n} />)}</div>
          ) : (
            <p className="empty-note">Belum ada liputan kegiatan. Tambahkan berita berkategori “Kegiatan” dari dashboard admin.</p>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="section-eyebrow"><Camera size={14} /> Galeri</span>
            <h2>Momen-Momen Kebersamaan</h2>
          </div>
          <div className="gallery-grid">
            {gallery.map((g, i) => (
              <figure key={i} className="gallery-item">
                <img src={g.src} alt={g.cap} loading="lazy" />
                <figcaption>{g.cap}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

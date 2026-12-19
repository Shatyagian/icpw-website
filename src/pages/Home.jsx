import { Link } from 'react-router-dom'
import { ShieldCheck, Eye, Scale, HeartHandshake, Newspaper, MapPinned, Users, ArrowRight, Flag, BookOpenCheck, Megaphone } from 'lucide-react'
import { useNews } from '../context/NewsContext.jsx'
import NewsCard from '../components/NewsCard.jsx'

export default function Home() {
  const { news, loading } = useNews()
  const published = news.filter((n) => n.status === 'published')
  const featured = published.filter((n) => n.featured)
  const latest = [...published].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3)
  const heroNews = featured[0] || latest[0]

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="hero-bg" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow"><Flag size={14} /> Organisasi Masyarakat Sipil · Patriotik · Independen</span>
            <h1>
              Mengawal Kinerja<br />
              <span className="text-gold">Kepolisian,</span><br />
              Menjaga <span className="text-red-light">Kepercayaan</span> Publik.
            </h1>
            <p>
              <strong>ICPW (Indonesian Civilian Police Watch)</strong> adalah wadah masyarakat sipil
              yang memantau, mengkritisi secara konstruktif, dan mendukung profesionalisme
              Kepolisian Republik Indonesia — demi keamanan dan kehormatan NKRI.
            </p>
            <div className="hero-actions">
              <Link to="/berita" className="btn btn-red"><Newspaper size={18} /> Baca Berita Terkini</Link>
              <Link to="/tentang" className="btn btn-outline-light"><BookOpenCheck size={18} /> Kenali ICPW</Link>
            </div>
            <div className="hero-pancasila">
              <span>PANCASILA</span>
              <p>Ketuhanan · Kemanusiaan · Persatuan · Kerakyatan · Keadilan Sosial</p>
            </div>
          </div>

          <div className="hero-card">
            {heroNews && (
              <>
                <img src={heroNews.image} alt={heroNews.title}
                  onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=1200&auto=format&fit=crop' }} />
                <div className="hero-card-body">
                  <span className="badge-cat static">{heroNews.category}</span>
                  <h3>{heroNews.title}</h3>
                  <Link to={`/berita/${heroNews.slug}`} className="read-more light">Baca Berita <ArrowRight size={15} /></Link>
                </div>
              </>
            )}
          </div>
        </div>
        <div className="hero-stripes" aria-hidden="true"><i /><i /><i /></div>
      </section>

      {/* STATS */}
      <section className="stats-bar">
        <div className="container stats-grid">
          <div><strong>{published.length}+</strong><span>Berita Terbit</span></div>
          <div><strong>34</strong><span>Provinsi Terjangkau</span></div>
          <div><strong>120+</strong><span>Anggota & Koresponden</span></div>
          <div><strong>100%</strong><span>Independen & Transparan</span></div>
        </div>
      </section>

      {/* MISI */}
      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="section-eyebrow">Misi Kami</span>
            <h2>Mitra Kritis, Bukan Sekadar Penonton</h2>
            <p>ICPW berdiri di sisi masyarakat: memantau dengan data, mengkritik dengan etika, dan mendukung dengan ketulusan.</p>
          </div>
          <div className="grid-4">
            {[
              { icon: <Eye />, title: 'Pemantauan Publik', desc: 'Mengamati pelayanan dan kinerja kepolisian di lapangan secara objektif dan berkala.' },
              { icon: <Scale />, title: 'Kontrol Sosial Sehat', desc: 'Menyampaikan kritik berdasar data dan apresiasi atas kinerja yang baik.' },
              { icon: <ShieldCheck />, title: 'Edukasi Masyarakat', desc: 'Mengenalkan hak warga, layanan 110, dan jalur pengaduan yang benar.' },
              { icon: <HeartHandshake />, title: 'Semangat Kebangsaan', desc: 'Merawat persatuan dan kepercayaan antara rakyat dan aparat penegak hukum.' },
            ].map((c, i) => (
              <div className="feature-card" key={i}>
                <div className="feature-icon">{c.icon}</div>
                <h3>{c.title}</h3><p>{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BERITA TERBARU */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-head row-head">
            <div>
              <span className="section-eyebrow">Kabar Terkini</span>
              <h2>Berita Terbaru ICPW</h2>
            </div>
            <Link to="/berita" className="btn btn-navy btn-sm">Semua Berita <ArrowRight size={16} /></Link>
          </div>
          {loading ? (
            <p className="empty-note">Memuat berita dari server…</p>
          ) : latest.length ? (
            <div className="grid-3">{latest.map((n) => <NewsCard key={n.id} item={n} />)}</div>
          ) : (
            <p className="empty-note">Belum ada berita terbit. Silakan login admin dan terbitkan berita pertama Anda.</p>
          )}
        </div>
      </section>

      {/* QUOTE PATRIOT */}
      <section className="patriot-quote">
        <div className="container">
          <Flag className="quote-icon" size={36} />
          <blockquote>“Kemerdekaan yang kita nikmati hari ini adalah titipan. Menjaganya adalah kerja bersama — rakyat dan polisinya, dalam satu barisan.”</blockquote>
          <p>— Semangat ICPW, untuk Indonesia yang aman dan bermartabat</p>
        </div>
      </section>

      {/* CTA */}
      <section className="section">
        <div className="container cta-grid">
          <div className="cta-card navy">
            <Megaphone size={30} /><h3>Sampaikan Laporan & Aspirasi</h3>
            <p>Punya informasi atau keluhan terkait pelayanan kepolisian? Sampaikan melalui form kontak kami — tim ICPW akan menindaklanjutinya.</p>
            <Link to="/kontak" className="btn btn-gold btn-sm">Hubungi Kami</Link>
          </div>
          <div className="cta-card red">
            <Users size={30} /><h3>Bergabung Jadi Koresponden</h3>
            <p>Menjadi mata dan telinga ICPW di daerahmu. Dapatkan pelatihan jurnalisme warga dan berkontribusi untuk negeri.</p>
            <Link to="/kontak" className="btn btn-light btn-sm">Daftar Minat</Link>
          </div>
          <div className="cta-card gold">
            <MapPinned size={30} /><h3>Wilayah Pantauan</h3>
            <p>Dari Sabang sampai Merauke, koresponden ICPW hadir memantau pelayanan publik kepolisian di seluruh Indonesia.</p>
            <Link to="/kegiatan" className="btn btn-navy btn-sm">Lihat Kegiatan</Link>
          </div>
        </div>
      </section>
    </>
  )
}

import { Target, Eye, Gem, Users, ShieldCheck, Landmark } from 'lucide-react'

const values = [
  { icon: <ShieldCheck />, title: 'Integritas', desc: 'Independen dari kepentingan politik praktis dan tekanan kelompok mana pun.' },
  { icon: <Landmark />, title: 'Nasionalisme', desc: 'Menempatkan kepentingan bangsa dan keutuhan NKRI di atas kepentingan pribadi/golongan.' },
  { icon: <Eye />, title: 'Transparansi', desc: 'Setiap temuan dan laporan disampaikan terbuka, berimbang, dan terverifikasi.' },
  { icon: <Gem />, title: 'Profesionalisme', desc: 'Kritik berbasis data, etika jurnalistik, dan tanggung jawab publik.' },
]

const structure = [
  { role: 'Ketua Umum', name: 'Pengurus Pusat ICPW' },
  { role: 'Sekretaris Jenderal', name: 'Divisi Kesekretariatan' },
  { role: 'Bendahara Umum', name: 'Divisi Keuangan & Audit Internal' },
  { role: 'Ketua Divisi Pemantauan', name: 'Tim Monitoring Kinerja Kepolisian' },
  { role: 'Ketua Divisi Publikasi & Media', name: 'Redaksi Portal Berita ICPW' },
  { role: 'Ketua Divisi Kegiatan & Edukasi', name: 'Tim Pelatihan & Sosialisasi Warga' },
  { role: 'Koordinator Koresponden Daerah', name: 'Jejaring 34 Provinsi' },
]

export default function About() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow light"><Landmark size={14} /> Tentang Kami</span>
          <h1>Indonesian Civilian<br />Police Watch</h1>
          <p>Mengawal kinerja kepolisian, menjaga kepercayaan publik — dengan semangat kebangsaan dan keberanian untuk jujur.</p>
        </div>
      </section>

      <section className="section">
        <div className="container about-grid">
          <div>
            <span className="section-eyebrow">Sejarah Singkat</span>
            <h2>Lahir dari Kepedulian Warga<br />untuk Negeri</h2>
            <p>
              ICPW lahir dari kegelisahan sekelompok jurnalis, akademisi, dan warga peduli keamanan yang
              melihat betapa pentingnya pengawasan masyarakat sipil terhadap institusi kepolisian.
            </p>
            <p>
              Bukan untuk menjadi lawan apalagi menghakimi. ICPW hadir sebagai <strong>mitra kritis</strong>:
              memantau pelayanan kepolisian, menyampaikan temuan secara bertanggung jawab, memberi apresiasi
              atas kinerja baik, dan mengingatkan dengan data ketika ada yang perlu diperbaiki.
            </p>
            <p>
              Dengan jejaring koresponden di seluruh provinsi, ICPW berupaya menjadi jembatan kepercayaan
              antara rakyat dan polisinya — sejalan dengan semangat <em>“Polri yang Presisi dan dicintai masyarakat.”</em>
            </p>
          </div>
          <img className="about-img"
            src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=1200&auto=format&fit=crop" alt="Kegiatan ICPW" />
        </div>
      </section>

      <section className="section section-alt">
        <div className="container grid-2">
          <div className="info-card">
            <div className="feature-icon"><Eye /></div>
            <h3>Visi</h3>
            <p>Menjadi organisasi masyarakat sipil terpercaya yang berperan aktif mewujudkan kepolisian Indonesia yang profesional, transparan, dan dicintai rakyat dalam bingkai NKRI.</p>
          </div>
          <div className="info-card">
            <div className="feature-icon red"><Target /></div>
            <h3>Misi</h3>
            <ul className="check-list">
              <li>Memantau kinerja dan pelayanan kepolisian secara independen & berkala.</li>
              <li>Mengedukasi masyarakat mengenai hak-hak warga dan layanan kepolisian.</li>
              <li>Menerbitkan laporan dan berita yang berimbang, terverifikasi, dan bermanfaat.</li>
              <li>Membangun kemitraan kritis-konstruktif dengan institusi kepolisian.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="section-eyebrow">Nilai-Nilai Kami</span>
            <h2>Berpegang pada Empat Nilai Utama</h2>
          </div>
          <div className="grid-4">
            {values.map((v, i) => (
              <div className="feature-card" key={i}>
                <div className="feature-icon">{v.icon}</div><h3>{v.title}</h3><p>{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <span className="section-eyebrow"><Users size={14} /> Struktur Organisasi</span>
            <h2>Pengurus & Divisi ICPW</h2>
            <p>Struktur dapat disesuaikan dengan AD/ART organisasi pada versi produksi.</p>
          </div>
          <div className="structure-list">
            {structure.map((s, i) => (
              <div className="structure-row" key={i}>
                <span className="structure-num">{String(i + 1).padStart(2, '0')}</span>
                <strong>{s.role}</strong>
                <span>{s.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

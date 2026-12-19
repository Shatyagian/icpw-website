import { Link } from 'react-router-dom'
import { Mail, Phone, MapPin, Shield, ChevronRight } from 'lucide-react'
import Logo from './Logo.jsx'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="flag-strip" />
      <div className="container footer-grid">
        <div>
          <Logo />
          <p className="footer-motto">“Mengawal Kinerja Kepolisian,<br />Menjaga Kepercayaan Publik.”</p>
          <p className="footer-desc">
            ICPW adalah organisasi masyarakat sipil yang independen dan patriotik,
            berperan sebagai mitra kritis kepolisian demi Indonesia yang aman, adil, dan bermartabat.
          </p>
        </div>

        <div>
          <h4>Navigasi</h4>
          <ul className="footer-links">
            <li><Link to="/"><ChevronRight size={14} /> Beranda</Link></li>
            <li><Link to="/tentang"><ChevronRight size={14} /> Tentang Kami</Link></li>
            <li><Link to="/berita"><ChevronRight size={14} /> Berita</Link></li>
            <li><Link to="/kegiatan"><ChevronRight size={14} /> Kegiatan & Galeri</Link></li>
            <li><Link to="/kontak"><ChevronRight size={14} /> Kontak</Link></li>
          </ul>
        </div>

        <div>
          <h4>Kategori Berita</h4>
          <ul className="footer-links">
            <li><Link to="/berita?kategori=Berita%20Utama"><ChevronRight size={14} /> Berita Utama</Link></li>
            <li><Link to="/berita?kategori=Kegiatan"><ChevronRight size={14} /> Kegiatan</Link></li>
            <li><Link to="/berita?kategori=Opini"><ChevronRight size={14} /> Opini</Link></li>
          </ul>
        </div>

        <div>
          <h4>Kontak Kami</h4>
          <ul className="footer-contact">
            <li><MapPin size={16} /> Jl. Bhayangkara Raya No. 88,<br />Jakarta Selatan, DKI Jakarta</li>
            <li><Mail size={16} /> sekretariat@icpw.or.id</li>
            <li><Phone size={16} /> (021) 7200-110</li>
            <li><Shield size={16} /> Layanan Darurat Polri: <strong>110</strong></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© {new Date().getFullYear()} ICPW — Indonesian Civilian Police Watch. Seluruh hak cipta dilindungi.</span>
          <span className="pancasila">Berdasarkan Pancasila · Untuk Indonesia 🇮🇩</span>
        </div>
      </div>
    </footer>
  )
}

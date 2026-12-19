import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Newspaper } from 'lucide-react'
import { useNews } from '../context/NewsContext.jsx'
import { CATEGORIES } from '../data/seed.js'
import NewsCard from '../components/NewsCard.jsx'

export default function News() {
  const { news, loading, error } = useNews()
  const [params] = useSearchParams()
  const initialCat = params.get('kategori') || 'Semua'
  const [category, setCategory] = useState(initialCat)
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    return news
      .filter((n) => n.status === 'published')
      .filter((n) => (category === 'Semua' ? true : n.category === category))
      .filter((n) => {
        const q = query.toLowerCase().trim()
        if (!q) return true
        return (n.title + ' ' + n.excerpt + ' ' + n.author).toLowerCase().includes(q)
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [news, category, query])

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow light"><Newspaper size={14} /> Portal Berita</span>
          <h1>Berita & Publikasi ICPW</h1>
          <p>Kabar terkini seputar pemantauan kinerja kepolisian, kegiatan organisasi, dan opini kebangsaan.</p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="news-toolbar">
            <div className="cat-pills" role="tablist" aria-label="Filter kategori">
              {['Semua', ...CATEGORIES].map((c) => (
                <button key={c} className={category === c ? 'pill active' : 'pill'} onClick={() => setCategory(c)}>{c}</button>
              ))}
            </div>
            <label className="search-box">
              <Search size={18} />
              <input type="search" placeholder="Cari judul, penulis, kata kunci…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Cari berita" />
            </label>
          </div>

          <p className="result-count">Menampilkan <strong>{filtered.length}</strong> berita{category !== 'Semua' && <> kategori <strong>{category}</strong></>}</p>

          {loading ? (
            <p className="empty-note">Memuat berita dari server…</p>
          ) : error ? (
            <p className="alert error">{error}<br />Pastikan server API berjalan (<code>npm run server</code>), lalu muat ulang halaman.</p>
          ) : filtered.length ? (
            <div className="grid-3">{filtered.map((n) => <NewsCard key={n.id} item={n} />)}</div>
          ) : (
            <div className="empty-box">
              <Newspaper size={42} />
              <h3>Belum ada berita ditemukan</h3>
              <p>Coba kata kunci lain atau pilih kategori berbeda.</p>
              <button className="btn btn-navy btn-sm" onClick={() => { setQuery(''); setCategory('Semua') }}>Atur Ulang Filter</button>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

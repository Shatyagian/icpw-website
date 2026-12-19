import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search, Pencil, Trash2, Eye, Star } from 'lucide-react'
import { useNews } from '../../context/NewsContext.jsx'
import { CATEGORIES } from '../../data/seed.js'
import { formatDate } from '../../components/NewsCard.jsx'

export default function NewsManage() {
  const { news, deleteNews } = useNews()
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState('Semua')
  const [status, setStatus] = useState('Semua')

  const filtered = useMemo(() => news.filter((n) => {
    const q = query.toLowerCase()
    const okQ = !q || (n.title + n.author).toLowerCase().includes(q)
    const okC = cat === 'Semua' || n.category === cat
    const okS = status === 'Semua' || n.status === status
    return okQ && okC && okS
  }).sort((a, b) => new Date(b.date) - new Date(a.date)), [news, query, cat, status])

  const remove = async (n) => {
    if (!confirm(`Hapus berita "${n.title}"? Tindakan ini tidak dapat dibatalkan.`)) return
    try { await deleteNews(n.id) } catch (e) { alert(e.message || 'Gagal menghapus berita.') }
  }

  return (
    <>
      <div className="admin-head">
        <div><h1>Kelola Berita</h1><p>{news.length} berita total · {news.filter((n) => n.status === 'published').length} terbit · {news.filter((n) => n.status === 'draft').length} draft</p></div>
        <Link to="/admin/berita/tambah" className="btn btn-red btn-sm"><Plus size={16} /> Tambah Berita</Link>
      </div>

      <div className="panel">
        <div className="table-toolbar">
          <label className="search-box grow"><Search size={17} /><input placeholder="Cari judul / penulis…" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter kategori">
            <option>Semua</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
            <option value="Semua">Semua Status</option>
            <option value="published">Terbit</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        {filtered.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Berita</th><th>Kategori</th><th>Tanggal</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                {filtered.map((n) => (
                  <tr key={n.id}>
                    <td>
                      <div className="cell-news">
                        <img src={n.image} alt="" onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=400&auto=format&fit=crop' }} />
                        <div><strong>{n.title}</strong><span>oleh {n.author}{n.featured && <> · <Star size={12} fill="#B57E00" color="#B57E00" /> Unggulan</>}</span></div>
                      </div>
                    </td>
                    <td><span className="tag">{n.category}</span></td>
                    <td>{formatDate(n.date)}</td>
                    <td><span className={n.status === 'published' ? 'status-pill published' : 'status-pill draft'}>{n.status === 'published' ? 'Terbit' : 'Draft'}</span></td>
                    <td>
                      <div className="row-actions">
                        {n.status === 'published' && <Link className="icon-btn" to={`/berita/${n.slug}`} title="Lihat di website"><Eye size={16} /></Link>}
                        <Link className="icon-btn edit" to={`/admin/berita/edit/${n.id}`} title="Edit"><Pencil size={16} /></Link>
                        <button className="icon-btn danger" onClick={() => remove(n)} title="Hapus"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="panel-empty">Tidak ada berita yang cocok dengan filter. <Link to="/admin/berita/tambah">Buat berita baru →</Link></p>}
      </div>
    </>
  )
}

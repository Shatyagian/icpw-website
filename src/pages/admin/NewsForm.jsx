import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save, CheckCircle2, AlertCircle, Image as ImageIcon } from 'lucide-react'
import { useNews } from '../../context/NewsContext.jsx'
import { CATEGORIES } from '../../data/seed.js'

const today = () => new Date().toISOString().slice(0, 10)

export default function NewsForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { news, addNews, updateNews, slugify } = useNews()
  const navigate = useNavigate()

  const existing = isEdit ? news.find((n) => n.id === id) : null

  const [form, setForm] = useState({
    title: '', category: 'Berita Utama', excerpt: '', content: '',
    author: 'Redaksi ICPW', date: today(),
    image: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=1400&auto=format&fit=crop',
    status: 'published', featured: false,
  })
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => { if (existing) setForm(existing) }, [id]) // eslint-disable-line

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.title.trim() || !form.excerpt.trim() || !form.content.trim() || !form.author.trim()) {
      setError('Judul, ringkasan, isi berita, dan penulis wajib diisi.'); return
    }
    const payload = { ...form, slug: slugify(form.title) }
    try {
      if (isEdit) await updateNews(id, payload); else await addNews(payload)
      setSaved(true); setError('')
      setTimeout(() => navigate('/admin/berita'), 900)
    } catch (err) {
      setError(err.status === 401 ? 'Sesi berakhir. Silakan login ulang untuk menyimpan berita.' : (err.message || 'Gagal menyimpan berita.'))
    }
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <Link to="/admin/berita" className="back-link"><ArrowLeft size={15} /> Kembali ke Kelola Berita</Link>
          <h1>{isEdit ? 'Edit Berita' : 'Tambah Berita Baru'}</h1>
          <p>{isEdit ? 'Perbarui isi berita lalu simpan perubahan.' : 'Isi formulir berikut untuk menerbitkan berita di portal ICPW.'}</p>
        </div>
      </div>

      <form className="panel news-form" onSubmit={submit} noValidate>
        {saved && <p className="alert success"><CheckCircle2 size={16} /> Berita tersimpan! Mengalihkan ke daftar berita…</p>}
        {error && <p className="alert error"><AlertCircle size={16} /> {error}</p>}

        <label>Judul Berita *
          <input value={form.title} onChange={set('title')} placeholder="Contoh: ICPW Gelar Kegiatan Sosialisasi di Daerah" required />
          <small>Slug (tautan): <code>/berita/{slugify(form.title || 'judul-berita')}</code></small>
        </label>

        <div className="form-row-2">
          <label>Kategori *
            <select value={form.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Status Publikasi *
            <select value={form.status} onChange={set('status')}>
              <option value="published">Terbit (tampil di website)</option>
              <option value="draft">Draft (hanya di admin)</option>
            </select>
          </label>
        </div>

        <div className="form-row-2">
          <label>Penulis *
            <input value={form.author} onChange={set('author')} required />
          </label>
          <label>Tanggal Terbit *
            <input type="date" value={form.date} onChange={set('date')} required />
          </label>
        </div>

        <label>Ringkasan (excerpt) *
          <textarea rows={3} value={form.excerpt} onChange={set('excerpt')} placeholder="Satu-dua kalimat pembuka yang menarik…" required />
        </label>

        <label>Isi Berita *
          <textarea rows={12} value={form.content} onChange={set('content')} placeholder={"Tulis isi berita lengkap di sini.\n\nPisahkan paragraf dengan baris kosong — setiap paragraf akan tampil rapi di halaman detail."} required />
        </label>

        <label>URL Gambar Sampul
          <input value={form.image} onChange={set('image')} placeholder="https://…" />
        </label>
        <div className="img-preview">
          <ImageIcon size={16} />
          <img src={form.image} alt="Pratinjau sampul" onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=800&auto=format&fit=crop' }} />
        </div>

        <label className="checkbox-row">
          <input type="checkbox" checked={form.featured} onChange={set('featured')} />
          <span><strong>Berita Unggulan</strong> — tampil menonjol di beranda</span>
        </label>

        <div className="form-actions">
          <Link to="/admin/berita" className="btn btn-outline">Batal</Link>
          <button type="submit" className="btn btn-red"><Save size={17} /> {isEdit ? 'Simpan Perubahan' : 'Simpan & Terbitkan'}</button>
        </div>
      </form>
    </>
  )
}

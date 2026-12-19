import { Link, useParams, Navigate } from 'react-router-dom'
import { CalendarDays, User, FolderOpen, ArrowLeft, Share2, Star } from 'lucide-react'
import { useNews } from '../context/NewsContext.jsx'
import NewsCard, { formatDate } from '../components/NewsCard.jsx'
import { useState } from 'react'

export default function NewsDetail() {
  const { slug } = useParams()
  const { news } = useNews()
  const [copied, setCopied] = useState(false)
  const item = news.find((n) => n.slug === slug && n.status === 'published')

  if (!item) return <Navigate to="/berita" replace />

  const related = news.filter((n) => n.status === 'published' && n.category === item.category && n.id !== item.id).slice(0, 3)
  const paragraphs = item.content.split(/\n{2,}/).filter(Boolean)

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    } catch (_) {}
  }

  return (
    <section className="section detail-section">
      <div className="container narrow">
        <Link to="/berita" className="back-link"><ArrowLeft size={16} /> Kembali ke Berita</Link>

        <div className="detail-head">
          <div className="meta-row badges">
            <span className="badge-cat static">{item.category}</span>
            {item.featured && <span className="badge-featured static"><Star size={12} fill="currentColor" /> Unggulan</span>}
          </div>
          <h1>{item.title}</h1>
          <p className="detail-lead">{item.excerpt}</p>
          <div className="detail-meta">
            <span><User size={15} /> {item.author}</span>
            <span><CalendarDays size={15} /> {formatDate(item.date)}</span>
            <span><FolderOpen size={15} /> {item.category}</span>
            <button className="share-btn" onClick={share}><Share2 size={15} /> {copied ? 'Tautan disalin!' : 'Bagikan'}</button>
          </div>
        </div>

        <figure className="detail-cover">
          <img src={item.image} alt={item.title}
            onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=1400&auto=format&fit=crop' }} />
          <figcaption>{item.title} — Dokumentasi ICPW</figcaption>
        </figure>

        <article className="detail-body">
          {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
        </article>

        <div className="detail-sign">
          <strong>Redaksi ICPW</strong>
          <span>Indonesian Civilian Police Watch — Mengawal Kinerja Kepolisian, Menjaga Kepercayaan Publik.</span>
        </div>
      </div>

      {related.length > 0 && (
        <div className="container">
          <h2 className="related-title">Berita Terkait — {item.category}</h2>
          <div className="grid-3">{related.map((n) => <NewsCard key={n.id} item={n} />)}</div>
        </div>
      )}
    </section>
  )
}

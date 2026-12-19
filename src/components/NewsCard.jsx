import { Link } from 'react-router-dom'
import { CalendarDays, User, ArrowRight, Star } from 'lucide-react'

export const formatDate = (iso) => {
  try {
    return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch (_) { return iso }
}

export default function NewsCard({ item }) {
  return (
    <article className="news-card">
      <Link to={`/berita/${item.slug}`} className="news-card-img" aria-label={item.title}>
        <img src={item.image || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=1200&auto=format&fit=crop'} alt={item.title} loading="lazy"
          onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=1200&auto=format&fit=crop' }} />
        <span className="badge-cat">{item.category}</span>
        {item.featured && <span className="badge-featured"><Star size={12} fill="currentColor" /> Unggulan</span>}
      </Link>
      <div className="news-card-body">
        <div className="meta-row">
          <span><CalendarDays size={14} /> {formatDate(item.date)}</span>
          <span><User size={14} /> {item.author}</span>
        </div>
        <h3><Link to={`/berita/${item.slug}`}>{item.title}</Link></h3>
        <p>{item.excerpt}</p>
        <Link to={`/berita/${item.slug}`} className="read-more">Baca Selengkapnya <ArrowRight size={16} /></Link>
      </div>
    </article>
  )
}

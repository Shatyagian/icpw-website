import { Mail, MailOpen, Trash2, User, CalendarDays } from 'lucide-react'
import { useNews } from '../../context/NewsContext.jsx'

export default function Messages() {
  const { messages, deleteMessage } = useNews()

  const remove = async (m) => {
    if (!confirm(`Hapus pesan dari ${m.name}?`)) return
    try { await deleteMessage(m.id) } catch (e) { alert(e.message || 'Gagal menghapus pesan.') }
  }

  return (
    <>
      <div className="admin-head">
        <div><h1>Pesan Masuk</h1><p>{messages.length} pesan dari formulir kontak website.</p></div>
      </div>

      {messages.length ? (
        <div className="message-list">
          {messages.map((m) => (
            <article className="panel message-card" key={m.id}>
              <div className="message-head">
                <span className="mini-avatar lg">{m.name.charAt(0).toUpperCase()}</span>
                <div className="message-title">
                  <h3>{m.subject}</h3>
                  <p><User size={13} /> {m.name} · <Mail size={13} /> <a href={`mailto:${m.email}`}>{m.email}</a> · <CalendarDays size={13} /> {new Date(m.date).toLocaleString('id-ID')}</p>
                </div>
                <div className="row-actions">
                  <a className="icon-btn" href={`mailto:${m.email}?subject=Re:%20${encodeURIComponent(m.subject)}`} title="Balas via email"><MailOpen size={16} /></a>
                  <button className="icon-btn danger" onClick={() => remove(m)} title="Hapus pesan"><Trash2 size={16} /></button>
                </div>
              </div>
              <p className="message-body">{m.message}</p>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel empty-panel"><Mail size={40} /><h3>Belum ada pesan</h3><p>Pesan yang dikirim pengunjung lewat halaman Kontak akan muncul di sini.</p></div>
      )}
    </>
  )
}

import { useEffect, useState } from 'react'
import { Search, History, AlertCircle, Send } from 'lucide-react'
import { apiGet } from '../../lib/api.js'

const ACTIONS = [
  { value: '', label: 'Semua Aksi' },
  { value: 'login', label: 'Login Berhasil' },
  { value: 'login_failed', label: 'Login Gagal' },
  { value: 'register', label: 'Register' },
  { value: 'register_failed', label: 'Register Gagal' },
  { value: 'logout', label: 'Logout' },
  { value: 'password_changed', label: 'Password Diganti' },
  { value: 'user_created', label: 'Admin Dibuat' },
  { value: 'user_deleted', label: 'Admin Dihapus' },
]

const actionLabel = (a) => ACTIONS.find((x) => x.value === a)?.label || a

function formatDateTime(iso) {
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
  } catch (_) { return iso }
}

export default function LoginHistory() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [action, setAction] = useState('')

  useEffect(() => {
    let alive = true
    setLoading(true)
    apiGet('/api/admin/login-history?limit=300')
      .then((d) => { if (alive) { setHistory(d.history || []); setError('') } })
      .catch((e) => {
        if (!alive) return
        setError(e.message?.includes('login_history')
          ? 'Tabel login_history belum ada di Supabase. Jalankan supabase/login_history.sql di SQL Editor, lalu muat ulang halaman ini.'
          : (e.message || 'Gagal memuat riwayat login.'))
      })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  const filtered = history.filter((h) => {
    const okAction = !action || h.action === action
    const q = query.toLowerCase().trim()
    const okQ = !q || `${h.username} ${h.name}`.toLowerCase().includes(q)
    return okAction && okQ
  })

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Riwayat Login</h1>
          <p>Catatan aktivitas akun admin: register, login berhasil/gagal, logout, dan perubahan akun. Salinan juga dapat dikirim ke Telegram bila bot dikonfigurasi.</p>
        </div>
      </div>

      {error && <p className="alert error"><AlertCircle size={16} /> {error}</p>}

      <section className="panel">
        <div className="panel-head">
          <h2><History size={18} /> Riwayat Aktivitas Login</h2>
          <span className="tag">{filtered.length} catatan</span>
        </div>

        <div className="table-toolbar">
          <label className="search-box grow"><Search size={17} /><input placeholder="Cari username / nama…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Cari riwayat" /></label>
          <select value={action} onChange={(e) => setAction(e.target.value)} aria-label="Filter jenis aksi">
            {ACTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </div>

        {loading ? (
          <p className="panel-empty">Memuat riwayat login…</p>
        ) : filtered.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>IP</th><th>Perangkat</th></tr></thead>
              <tbody>
                {filtered.map((h) => (
                  <tr key={h.id}>
                    <td className="nowrap-cell">{formatDateTime(h.createdAt)}</td>
                    <td>
                      <strong>{h.name || '-'}</strong>
                      <span className="cell-sub">@{h.username || '-'}</span>
                    </td>
                    <td><span className={`action-badge action-${h.action}`}>{actionLabel(h.action)}</span></td>
                    <td>{h.ip || '-'}</td>
                    <td className="ua-cell" title={h.userAgent || ''}>{h.userAgent || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-panel">
            <Send size={36} />
            <h3>Belum ada riwayat</h3>
            <p>Catatan akan muncul di sini setelah ada aktivitas login/registrasi yang tercatat. Notifikasi Telegram (bila dikonfigurasi) juga terkirim untuk kejadian baru.</p>
          </div>
        )}
      </section>
    </>
  )
}

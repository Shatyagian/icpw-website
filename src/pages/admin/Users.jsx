import { useEffect, useState } from 'react'
import { ShieldCheck, UserPlus, KeyRound, Trash2, Users as UsersIcon, CheckCircle2, AlertCircle, Mail, MailCheck, MailX } from 'lucide-react'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatDate } from '../../components/NewsCard.jsx'

export default function Users() {
  const { user, fetchUsers, createUser, deleteUser, changePassword } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [newUser, setNewUser] = useState({ name: '', username: '', email: '', password: '' })
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' })

  const load = async () => {
    setLoading(true)
    try { setUsers(await fetchUsers()) } catch (e) { setError(e.message) }
    setLoading(false)
  }
  useEffect(() => { load() }, []) // eslint-disable-line

  const flash = (msg) => { setSuccess(msg); setError(''); setTimeout(() => setSuccess(''), 6000) }

  const submitCreate = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const d = await createUser(newUser)
      setNewUser({ name: '', username: '', email: '', password: '' })
      await load()
      if (d?.emailSent) flash(`Akun dibuat. Email verifikasi dikirim ke ${newUser.email}.`)
      else flash(d?.warning || 'Akun admin baru berhasil dibuat.')
    } catch (err) { setError(err.message) }
  }

  const submitPassword = async (e) => {
    e.preventDefault()
    setError('')
    if (pw.newPassword.length < 8) { setError('Password baru minimal 8 karakter.'); return }
    if (pw.newPassword !== pw.confirm) { setError('Konfirmasi password baru tidak cocok.'); return }
    try {
      await changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword })
      setPw({ currentPassword: '', newPassword: '', confirm: '' })
      flash('Password berhasil diubah.')
    } catch (err) { setError(err.message) }
  }

  const remove = async (u) => {
    if (!confirm(`Hapus akun admin "${u.username}" (${u.name})? Akun ini tidak akan bisa login lagi.`)) return
    setError('')
    try {
      await deleteUser(u.id)
      await load()
      flash('Akun admin berhasil dihapus.')
    } catch (err) { setError(err.message) }
  }

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Kelola Admin</h1>
          <p>Sesuaikan akun Anda di sini masuk sebagai <strong>{user?.name}</strong> (@{user?.username}).</p>
        </div>
      </div>

      {success && <p className="alert success"><CheckCircle2 size={16} /> {success}</p>}
      {error && <p className="alert error"><AlertCircle size={16} /> {error}</p>}

      <section className="panel">
        <div className="panel-head">
          <h2><UsersIcon size={18} /> Daftar Admin ({users.length})</h2>
        </div>
        {loading ? <p className="panel-empty">Memuat daftar admin…</p> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Nama</th><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th>Dibuat</th><th>Aksi</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong>{u.id === user?.id && <span className="tag"> Anda</span>}</td>
                    <td>@{u.username}</td>
                    <td>{u.email ? <span className="email-cell">{u.email}</span> : <span className="muted-note">-</span>}</td>
                    <td><span className="tag">{u.role}</span></td>
                    <td>
                      {u.verified === false
                        ? <span className="tag tag-warn"><MailX size={13} /> Belum verifikasi</span>
                        : <span className="tag tag-ok"><MailCheck size={13} /> Terverifikasi</span>}
                    </td>
                    <td>{u.createdAt ? formatDate(u.createdAt) : '-'}</td>
                    <td>
                      {u.id === user?.id ? (
                        <span className="muted-note">Akun aktif</span>
                      ) : (
                        <button className="icon-btn danger" onClick={() => remove(u)} title="Hapus akun"><Trash2 size={16} /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="admin-grid-2">
        <section className="panel">
          <div className="panel-head"><h2><UserPlus size={18} /> Tambah Admin Baru</h2></div>
          <form className="stack-form" onSubmit={submitCreate}>
            <label>Nama Lengkap
              <input value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} required />
            </label>
            <label>Username
              <input value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} placeholder="min. 4 karakter" required />
            </label>
            <label>Email (untuk verifikasi)
              <input type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} placeholder="nama@email.com" required />
            </label>
            <label>Password awal (min. 8 karakter)
              <input type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} autoComplete="new-password" required />
            </label>
            <button className="btn btn-red btn-sm" type="submit"><UserPlus size={16} /> Buat Akun Admin</button>
            <p className="muted-note"><Mail size={13} /> Akun baru menerima email verifikasi dan baru bisa login setelah mengklik tautan tersebut.</p>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head"><h2><KeyRound size={18} /> Ganti Password Saya</h2></div>
          <form className="stack-form" onSubmit={submitPassword}>
            <label>Password saat ini
              <input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" required />
            </label>
            <label>Password baru (min. 8 karakter)
              <input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" required />
            </label>
            <label>Konfirmasi password baru
              <input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" required />
            </label>
            <button className="btn btn-navy btn-sm" type="submit"><ShieldCheck size={16} /> Ubah Password</button>
            <p className="muted-note">Saran: setelah membuat akun sendiri, ganti password akun demo <code>admin</code> atau hapus akun tersebut bila tidak dipakai.</p>
          </form>
        </section>
      </div>
    </>
  )
}

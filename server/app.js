import express from 'express'
import crypto from 'node:crypto'
import { seedNews, seedMessages, CATEGORIES } from '../src/data/seed.js'
import { hashPassword, verifyPassword } from './password.js'
import { loadDB, saveDB, useSupabase, recordLoginHistory, getLoginHistory } from './store.js'
import { notifyTelegram } from './notify.js'

const COOKIE_NAME = 'icpw_session'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

const app = express()
app.use(express.json({ limit: '1mb' }))

const tokenHash = (t) => crypto.createHash('sha256').update(t).digest('hex')
const slugify = (t) => String(t || '').toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-')
const publicUser = (u) => u && ({ id: u.id, name: u.name, username: u.username, role: u.role, createdAt: u.createdAt })

// ---------- data store (Supabase Postgres when SUPABASE_* env is set, else local JSON file) ----------
const seedFactory = async () => ({
  users: [{
    id: crypto.randomUUID(),
    name: 'Administrator ICPW',
    username: 'admin',
    passwordHash: await hashPassword('icpw2026'),
    role: 'Admin',
    createdAt: new Date().toISOString(),
  }],
  news: seedNews,
  messages: seedMessages,
  sessions: [],
})
let db = await loadDB(seedFactory)
console.log(`[ICPW] Data store: ${useSupabase ? 'Supabase Postgres' : 'file JSON lokal (fallback)'}`)

// ---------- helpers ----------
function parseCookies(req) {
  const out = {}
  const raw = req.headers.cookie || ''
  raw.split(';').forEach((part) => {
    const i = part.indexOf('=')
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim())
  })
  return out
}

function setSessionCookie(req, res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly${secure}; SameSite=Lax; Max-Age=${SESSION_TTL_MS / 1000}`)
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`)
}

function currentUser(req) {
  const token = parseCookies(req)[COOKIE_NAME]
  if (!token) return null
  const session = db.sessions.find((s) => s.tokenHash === tokenHash(token) && s.expiresAt > Date.now())
  if (!session) return null
  return db.users.find((u) => u.id === session.userId) || null
}

function requireAuth(req, res, next) {
  const user = currentUser(req)
  if (!user) return res.status(401).json({ error: 'Silakan login terlebih dahulu.' })
  req.user = user
  next()
}

function csrfGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
  const origin = req.headers.origin
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) {
        return res.status(403).json({ error: 'Permintaan tidak sah (origin tidak cocok).' })
      }
    } catch (_) { /* ignore malformed origin */ }
  }
  next()
}
app.use(csrfGuard)

// Reload state from the store at the start of every API request.
// Serverless instances each keep their own memory, so a cached copy would go
// stale across instances (e.g. a session created by instance A must be visible
// to instance B on the next request).
app.use('/api', async (req, res, next) => {
  try {
    db = await loadDB(seedFactory)
    next()
  } catch (err) {
    next(err)
  }
})

function validateCredentials({ name, username, password }) {
  if (!name || !String(name).trim()) return 'Nama wajib diisi.'
  if (!username || !/^[a-zA-Z0-9_.-]{4,30}$/.test(String(username).trim())) {
    return 'Username minimal 4 karakter dan hanya boleh huruf, angka, titik, garis bawah, atau strip.'
  }
  if (!password || String(password).length < 8) return 'Password minimal 8 karakter.'
  return null
}

function clientInfo(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
  return {
    ip: fwd || req.ip || req.socket?.remoteAddress || '',
    userAgent: String(req.headers['user-agent'] || ''),
  }
}

// Audit trail: record locally (Supabase/file) + mirror to Telegram when configured.
// Passwords/tokens are never included. Failures here must never break auth flows.
async function logHistory(req, action, userLike = {}) {
  const entry = {
    id: crypto.randomUUID(),
    username: userLike.username || '',
    name: userLike.name || '',
    action,
    ...clientInfo(req),
    createdAt: new Date().toISOString(),
  }
  try { await recordLoginHistory(entry) } catch (e) { console.error('[ICPW] login_history:', e.message) }
  try { await notifyTelegram(entry) } catch (_) {}
  return entry
}

async function createSession(req, res, user) {
  const token = crypto.randomBytes(32).toString('hex')
  db.sessions.push({ tokenHash: tokenHash(token), userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS })
  await saveDB(db)
  setSessionCookie(req, res, token)
}

// ---------- auth ----------
app.post('/api/auth/register', async (req, res) => {
  const { name, username, password } = req.body || {}
  const err = validateCredentials({ name, username, password })
  if (err) return res.status(400).json({ error: err })
  const uname = String(username).trim().toLowerCase()
  if (db.users.some((u) => u.username.toLowerCase() === uname)) {
    await logHistory(req, 'register_failed', { name, username })
    return res.status(409).json({ error: 'Username sudah digunakan. Pilih username lain.' })
  }
  const user = {
    id: crypto.randomUUID(),
    name: String(name).trim(),
    username: String(username).trim(),
    passwordHash: await hashPassword(String(password)),
    role: 'Admin',
    createdAt: new Date().toISOString(),
  }
  db.users.push(user)
  await createSession(req, res, user)
  await logHistory(req, 'register', user)
  res.status(201).json({ user: publicUser(user) })
})

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {}
  const user = db.users.find((u) => u.username.toLowerCase() === String(username || '').trim().toLowerCase())
  const ok = user && await verifyPassword(String(password || ''), user.passwordHash)
  if (!ok) {
    await logHistory(req, 'login_failed', { username: String(username || ''), name: user?.name || '' })
    return res.status(401).json({ error: 'Username atau password salah.' })
  }
  await createSession(req, res, user)
  await logHistory(req, 'login', user)
  res.json({ user: publicUser(user) })
})

app.post('/api/auth/logout', async (req, res) => {
  const actor = currentUser(req)
  const token = parseCookies(req)[COOKIE_NAME]
  if (token) db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash(token))
  await saveDB(db)
  clearSessionCookie(res)
  if (actor) await logHistory(req, 'logout', actor)
  res.json({ ok: true })
})

app.get('/api/auth/me', (req, res) => {
  const user = currentUser(req)
  res.json({ user: user ? publicUser(user) : null })
})

// ---------- user management (login required) ----------
app.get('/api/admin/users', requireAuth, (req, res) => {
  res.json({ users: db.users.map(publicUser) })
})

app.post('/api/admin/users', requireAuth, async (req, res) => {
  const { name, username, password } = req.body || {}
  const err = validateCredentials({ name, username, password })
  if (err) return res.status(400).json({ error: err })
  const uname = String(username).trim().toLowerCase()
  if (db.users.some((u) => u.username.toLowerCase() === uname)) {
    return res.status(409).json({ error: 'Username sudah digunakan.' })
  }
  const user = {
    id: crypto.randomUUID(),
    name: String(name).trim(),
    username: String(username).trim(),
    passwordHash: await hashPassword(String(password)),
    role: 'Admin',
    createdAt: new Date().toISOString(),
  }
  db.users.push(user)
  await saveDB(db)
  await logHistory(req, 'user_created', user)
  res.status(201).json({ user: publicUser(user) })
})

app.put('/api/admin/users/me/password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {}
  if (!newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: 'Password baru minimal 8 karakter.' })
  }
  const ok = await verifyPassword(String(currentPassword || ''), req.user.passwordHash)
  if (!ok) return res.status(401).json({ error: 'Password saat ini salah.' })
  req.user.passwordHash = await hashPassword(String(newPassword))
  await saveDB(db)
  await logHistory(req, 'password_changed', req.user)
  res.json({ ok: true })
})

app.delete('/api/admin/users/:id', requireAuth, async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'Anda tidak dapat menghapus akun yang sedang login.' })
  }
  if (db.users.length <= 1) {
    return res.status(400).json({ error: 'Tidak dapat menghapus satu-satunya admin.' })
  }
  const target = db.users.find((u) => u.id === req.params.id)
  if (!target) return res.status(404).json({ error: 'Akun tidak ditemukan.' })
  db.users = db.users.filter((u) => u.id !== req.params.id)
  db.sessions = db.sessions.filter((s) => s.userId !== req.params.id)
  await saveDB(db)
  await logHistory(req, 'user_deleted', target)
  res.json({ ok: true })
})

// ---------- login history (login required) ----------
app.get('/api/admin/login-history', requireAuth, async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '200', 10) || 200, 500)
  let history = await getLoginHistory(limit)
  const action = String(req.query.action || '')
  const q = String(req.query.q || '').toLowerCase().trim()
  if (action) history = history.filter((h) => h.action === action)
  if (q) history = history.filter((h) => `${h.username} ${h.name}`.toLowerCase().includes(q))
  res.json({ history })
})

// ---------- news ----------
app.get('/api/news', (req, res) => {
  const user = currentUser(req)
  const list = (user ? db.news : db.news.filter((n) => n.status === 'published'))
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
  res.json({ news: list })
})

app.get('/api/news/:slug', (req, res) => {
  const item = db.news.find((n) => n.slug === req.params.slug && n.status === 'published')
  if (!item) return res.status(404).json({ error: 'Berita tidak ditemukan.' })
  res.json({ news: item })
})

function cleanNews(body, existing = {}) {
  const item = {
    title: String(body.title || existing.title || '').trim(),
    category: CATEGORIES.includes(body.category) ? body.category : (existing.category || 'Berita Utama'),
    excerpt: String(body.excerpt || existing.excerpt || '').trim(),
    content: String(body.content || existing.content || '').trim(),
    author: String(body.author || existing.author || 'Redaksi ICPW').trim(),
    date: body.date || existing.date || new Date().toISOString().slice(0, 10),
    image: String(body.image || existing.image || '').trim(),
    status: body.status === 'draft' ? 'draft' : 'published',
    featured: Boolean(body.featured),
  }
  item.slug = body.slug ? slugify(body.slug) : slugify(item.title)
  return item
}

app.post('/api/admin/news', requireAuth, async (req, res) => {
  const item = cleanNews(req.body || {})
  if (!item.title || !item.excerpt || !item.content) {
    return res.status(400).json({ error: 'Judul, ringkasan, dan isi berita wajib diisi.' })
  }
  const created = { ...item, id: crypto.randomUUID() }
  db.news.unshift(created)
  await saveDB(db)
  res.status(201).json({ news: created })
})

app.put('/api/admin/news/:id', requireAuth, async (req, res) => {
  const idx = db.news.findIndex((n) => n.id === req.params.id)
  if (idx === -1) return res.status(404).json({ error: 'Berita tidak ditemukan.' })
  const updated = { ...cleanNews(req.body || {}, db.news[idx]), id: db.news[idx].id }
  if (!updated.title || !updated.excerpt || !updated.content) {
    return res.status(400).json({ error: 'Judul, ringkasan, dan isi berita wajib diisi.' })
  }
  db.news[idx] = updated
  await saveDB(db)
  res.json({ news: updated })
})

app.delete('/api/admin/news/:id', requireAuth, async (req, res) => {
  db.news = db.news.filter((n) => n.id !== req.params.id)
  await saveDB(db)
  res.json({ ok: true })
})

app.post('/api/admin/reset', requireAuth, async (req, res) => {
  db.news = seedNews
  db.messages = seedMessages
  await saveDB(db)
  res.json({ ok: true })
})

// ---------- messages ----------
app.post('/api/messages', async (req, res) => {
  const { name, email, subject, message } = req.body || {}
  if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Semua kolom pesan wajib diisi.' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Format email belum valid.' })
  }
  const item = {
    id: crypto.randomUUID(),
    name: String(name).trim(),
    email: String(email).trim(),
    subject: String(subject).trim(),
    message: String(message).trim(),
    date: new Date().toISOString(),
  }
  db.messages.unshift(item)
  await saveDB(db)
  res.status(201).json({ message: item })
})

app.get('/api/admin/messages', requireAuth, (req, res) => {
  res.json({ messages: db.messages })
})

app.delete('/api/admin/messages/:id', requireAuth, async (req, res) => {
  db.messages = db.messages.filter((m) => m.id !== req.params.id)
  await saveDB(db)
  res.json({ ok: true })
})

app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint API tidak ditemukan.' }))

// JSON error handler (malformed bodies, store errors, etc.) — always respond as JSON for /api
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  console.error('[ICPW] Error:', err?.message || err)
  const status = err?.status && Number.isInteger(err.status) ? err.status : 500
  const message = status === 400 && err?.type === 'entity.parse.failed'
    ? 'Body JSON tidak valid.'
    : (err?.message || 'Terjadi kesalahan pada server.')
  res.status(status).json({ error: message })
})

export default app

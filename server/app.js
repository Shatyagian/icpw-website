import express from 'express'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { seedNews, seedMessages, CATEGORIES } from '../src/data/seed.js'

const scrypt = promisify(crypto.scrypt)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
// Vercel serverless filesystems are read-only outside /tmp — store the JSON DB there in that case.
const DATA_DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'icpw-data') : path.join(__dirname, 'data')
const DB_PATH = process.env.ICPW_DB_PATH || path.join(DATA_DIR, 'db.json')
const COOKIE_NAME = 'icpw_session'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

const app = express()
app.use(express.json({ limit: '1mb' }))

// ---------- password hashing (scrypt + salt, never stored in plaintext) ----------
async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const key = await scrypt(password, salt, 64)
  return `${salt}:${key.toString('hex')}`
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false
  const [salt, hash] = stored.split(':')
  const key = await scrypt(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  return expected.length === key.length && crypto.timingSafeEqual(expected, key)
}

const tokenHash = (t) => crypto.createHash('sha256').update(t).digest('hex')
const slugify = (t) => String(t || '').toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-')
const publicUser = (u) => u && ({ id: u.id, name: u.name, username: u.username, role: u.role, createdAt: u.createdAt })

// ---------- server-side data store (JSON file on the server, NOT browser storage) ----------
// Production note: swap this file store for Supabase/Postgres (see supabase/schema.sql).
// The route handlers below only depend on loadDB/saveDB, so the swap is localized here.
let db = null

async function loadDB() {
  if (db) return db
  fs.mkdirSync(DATA_DIR, { recursive: true })
  if (fs.existsSync(DB_PATH)) {
    db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'))
  } else {
    db = {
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
    }
    saveDB()
  }
  // prune expired sessions
  const now = Date.now()
  const before = db.sessions.length
  db.sessions = db.sessions.filter((s) => s.expiresAt > now)
  if (db.sessions.length !== before) saveDB()
  return db
}

function saveDB() {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  const tmp = `${DB_PATH}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2))
  fs.renameSync(tmp, DB_PATH)
}

await loadDB()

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

function validateCredentials({ name, username, password }) {
  if (!name || !String(name).trim()) return 'Nama wajib diisi.'
  if (!username || !/^[a-zA-Z0-9_.-]{4,30}$/.test(String(username).trim())) {
    return 'Username minimal 4 karakter dan hanya boleh huruf, angka, titik, garis bawah, atau strip.'
  }
  if (!password || String(password).length < 8) return 'Password minimal 8 karakter.'
  return null
}

// ---------- auth ----------
app.post('/api/auth/register', async (req, res) => {
  const { name, username, password } = req.body || {}
  const err = validateCredentials({ name, username, password })
  if (err) return res.status(400).json({ error: err })
  const uname = String(username).trim().toLowerCase()
  if (db.users.some((u) => u.username.toLowerCase() === uname)) {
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
  const token = crypto.randomBytes(32).toString('hex')
  db.sessions.push({ tokenHash: tokenHash(token), userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS })
  saveDB()
  setSessionCookie(req, res, token)
  res.status(201).json({ user: publicUser(user) })
})

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {}
  const user = db.users.find((u) => u.username.toLowerCase() === String(username || '').trim().toLowerCase())
  const ok = user && await verifyPassword(String(password || ''), user.passwordHash)
  if (!ok) return res.status(401).json({ error: 'Username atau password salah.' })
  const token = crypto.randomBytes(32).toString('hex')
  db.sessions.push({ tokenHash: tokenHash(token), userId: user.id, expiresAt: Date.now() + SESSION_TTL_MS })
  saveDB()
  setSessionCookie(req, res, token)
  res.json({ user: publicUser(user) })
})

app.post('/api/auth/logout', (req, res) => {
  const token = parseCookies(req)[COOKIE_NAME]
  if (token) db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash(token))
  saveDB()
  clearSessionCookie(res)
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
  saveDB()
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
  saveDB()
  res.json({ ok: true })
})

app.delete('/api/admin/users/:id', requireAuth, (req, res) => {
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
  saveDB()
  res.json({ ok: true })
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

app.post('/api/admin/news', requireAuth, (req, res) => {
  const item = cleanNews(req.body || {})
  if (!item.title || !item.excerpt || !item.content) {
    return res.status(400).json({ error: 'Judul, ringkasan, dan isi berita wajib diisi.' })
  }
  const created = { ...item, id: crypto.randomUUID() }
  db.news.unshift(created)
  saveDB()
  res.status(201).json({ news: created })
})

app.put('/api/admin/news/:id', requireAuth, (req, res) => {
  const idx = db.news.findIndex((n) => n.id === req.params.id)
  if (idx === -1) return res.status(404).json({ error: 'Berita tidak ditemukan.' })
  const updated = { ...cleanNews(req.body || {}, db.news[idx]), id: db.news[idx].id }
  if (!updated.title || !updated.excerpt || !updated.content) {
    return res.status(400).json({ error: 'Judul, ringkasan, dan isi berita wajib diisi.' })
  }
  db.news[idx] = updated
  saveDB()
  res.json({ news: updated })
})

app.delete('/api/admin/news/:id', requireAuth, (req, res) => {
  db.news = db.news.filter((n) => n.id !== req.params.id)
  saveDB()
  res.json({ ok: true })
})

app.post('/api/admin/reset', requireAuth, (req, res) => {
  db.news = seedNews
  db.messages = seedMessages
  saveDB()
  res.json({ ok: true })
})

// ---------- messages ----------
app.post('/api/messages', (req, res) => {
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
  saveDB()
  res.status(201).json({ message: item })
})

app.get('/api/admin/messages', requireAuth, (req, res) => {
  res.json({ messages: db.messages })
})

app.delete('/api/admin/messages/:id', requireAuth, (req, res) => {
  db.messages = db.messages.filter((m) => m.id !== req.params.id)
  saveDB()
  res.json({ ok: true })
})

app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint API tidak ditemukan.' }))

export default app

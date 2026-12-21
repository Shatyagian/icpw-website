import express from 'express'
import crypto from 'node:crypto'
import { seedNews, seedMessages, CATEGORIES } from '../src/data/seed.js'
import { hashPassword, verifyPassword } from './password.js'
import { loadDB, saveDB, useSupabase, recordLoginHistory, getLoginHistory } from './store.js'
import { notifyTelegram } from './notify.js'
import { sendVerificationEmail, sendPasswordResetEmail, emailConfigured } from './email.js'

const COOKIE_NAME = 'icpw_session'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000
const VERIFY_TOKEN_TTL_MS = 48 * 60 * 60 * 1000 // tautan verifikasi berlaku 48 jam
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000 // tautan reset password berlaku 1 jam
const RESET_THROTTLE_MS = 60 * 1000 // kirim ulang email reset maks. 1x per menit per akun

const app = express()
app.use(express.json({ limit: '1mb' }))

const tokenHash = (t) => crypto.createHash('sha256').update(t).digest('hex')
const slugify = (t) => String(t || '').toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-')
const publicUser = (u) => u && ({ id: u.id, name: u.name, username: u.username, email: u.email || '', role: u.role, verified: u.verified !== false, createdAt: u.createdAt })
const appUrl = () => (process.env.APP_URL || `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'localhost:5173'}`).replace(/\/$/, '')
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const verifyUrl = (t) => `${appUrl()}/verify?token=${t}`

// ---------- data store (Supabase Postgres when SUPABASE_* env is set, else local JSON file) ----------
// Tanpa akun seed: admin pertama dibuat lewat /register (wajib verifikasi email).
const seedFactory = async () => ({
  users: [],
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

function validateCredentials({ name, username, password, email }) {
  if (!name || !String(name).trim()) return 'Nama wajib diisi.'
  if (!username || !/^[a-zA-Z0-9_.-]{4,30}$/.test(String(username).trim())) {
    return 'Username minimal 4 karakter dan hanya boleh huruf, angka, titik, garis bawah, atau strip.'
  }
  if (!password || String(password).length < 8) return 'Password minimal 8 karakter.'
  if (!String(email || '').trim() || !EMAIL_RE.test(String(email).trim())) {
    return 'Alamat email wajib diisi dan formatnya valid.'
  }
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
  const { name, username, password, email } = req.body || {}
  const err = validateCredentials({ name, username, password, email })
  if (err) return res.status(400).json({ error: err })
  const uname = String(username).trim().toLowerCase()
  const mail = String(email).trim().toLowerCase()
  if (db.users.some((u) => u.username.toLowerCase() === uname)) {
    await logHistory(req, 'register_failed', { name, username })
    return res.status(409).json({ error: 'Username sudah digunakan. Pilih username lain.' })
  }
  if (db.users.some((u) => (u.email || '').toLowerCase() === mail)) {
    await logHistory(req, 'register_failed', { name, username, email: mail })
    return res.status(409).json({ error: 'Email sudah terdaftar. Gunakan email lain atau login dengan akun yang sudah ada.' })
  }
  if (!emailConfigured()) {
    return res.status(503).json({ error: 'Verifikasi email belum aktif di server (BREVO_API_KEY / BREVO_SENDER_EMAIL belum diatur). Hubungi pengelola website.' })
  }
  const rawVerificationToken = crypto.randomBytes(32).toString('hex')
  const user = {
    id: crypto.randomUUID(),
    name: String(name).trim(),
    username: String(username).trim(),
    email: mail,
    passwordHash: await hashPassword(String(password)),
    role: 'Admin',
    verified: false,
    verificationToken: tokenHash(rawVerificationToken),
    verificationExpires: Date.now() + VERIFY_TOKEN_TTL_MS,
    createdAt: new Date().toISOString(),
  }
  db.users.push(user)
  await saveDB(db)
  await logHistory(req, 'register', publicUser(user))
  try {
    await sendVerificationEmail({
      to: user.email,
      toName: user.name,
      verifyUrl: verifyUrl(rawVerificationToken),
      appUrl: appUrl(),
    })
    await logHistory(req, 'verification_email_sent', publicUser(user))
  } catch (e) {
    console.error('[ICPW] Kirim email verifikasi gagal:', e.message)
    // Akun tetap tersimpan; user bisa minta kirim ulang dari halaman login.
    return res.status(201).json({
      user: publicUser(user),
      needsVerification: true,
      emailSent: false,
      warning: `Akun dibuat, tetapi email verifikasi gagal dikirim (${e.message}). Gunakan tombol "Kirim ulang" di halaman login.`,
    })
  }
  res.status(201).json({
    user: null,
    needsVerification: true,
    emailSent: true,
    message: `Akun berhasil dibuat. Cek email <strong>${user.email}</strong> untuk tautan verifikasi (berlaku 48 jam) sebelum login.`,
  })
})

// Verifikasi akun lewat tautan dari email: /api/auth/verify?token=...
app.get('/api/auth/verify', async (req, res) => {
  const token = String(req.query.token || '')
  if (!token) return res.status(400).json({ error: 'Token verifikasi tidak ada.' })
  const user = db.users.find((u) => /^[a-f0-9]{64}$/.test(u.verificationToken || '') && crypto.timingSafeEqual(
    Buffer.from(u.verificationToken, 'hex'),
    Buffer.from(tokenHash(token), 'hex'),
  ))
  if (!user) return res.status(400).json({ error: 'Tautan verifikasi tidak valid atau sudah pernah dipakai.' })
  if (user.verified) return res.json({ ok: true, alreadyVerified: true, user: publicUser(user) })
  if (Date.now() > Number(user.verificationExpires || 0)) {
    return res.status(400).json({ error: 'Tautan verifikasi sudah kedaluwarsa. Minta kirim ulang email verifikasi.', expired: true })
  }
  user.verified = true
  user.verificationToken = null
  user.verificationExpires = null
  await saveDB(db)
  await logHistory(req, 'email_verified', publicUser(user))
  res.json({ ok: true, user: publicUser(user) })
})

// Kirim ulang email verifikasi (dipakai saat token kedaluwarsa / email gagal terkirim).
app.post('/api/auth/verify/resend', async (req, res) => {
  const { username } = req.body || {}
  const uname = String(username || '').trim().toLowerCase()
  const user = db.users.find((u) => u.username.toLowerCase() === uname)
  if (!user || !user.email) {
    // Jangan bocorkan keberadaan akun; tetap balas sukses generik.
    return res.json({ ok: true, message: 'Jika akun tersebut ada dan belum terverifikasi, email verifikasi telah dikirim.' })
  }
  if (user.verified) return res.json({ ok: true, alreadyVerified: true })
  if (!emailConfigured()) {
    return res.status(503).json({ error: 'Email belum dikonfigurasi di server. Hubungi pengelola website.' })
  }
  const rawVerificationToken = crypto.randomBytes(32).toString('hex')
  user.verificationToken = tokenHash(rawVerificationToken)
  user.verificationExpires = Date.now() + VERIFY_TOKEN_TTL_MS
  await saveDB(db)
  try {
    await sendVerificationEmail({
      to: user.email,
      toName: user.name,
      verifyUrl: verifyUrl(rawVerificationToken),
      appUrl: appUrl(),
    })
    await logHistory(req, 'verification_email_resent', publicUser(user))
  } catch (e) {
    console.error('[ICPW] Kirim ulang verifikasi gagal:', e.message)
    return res.status(502).json({ error: `Gagal mengirim email: ${e.message}` })
  }
  res.json({ ok: true, message: 'Email verifikasi telah dikirim ulang. Cek kotak masuk Anda (termasuk folder spam).' })
})

// ---------- lupa / reset password ----------
// Throttle ringan per user (anti-spam kirim email).
const resetThrottle = new Map() // userId -> timestamp permintaan terakhir

app.post('/api/auth/forgot-password', async (req, res) => {
  const { identifier } = req.body || {}
  const ident = String(identifier || '').trim().toLowerCase()
  const user = ident
    ? db.users.find((u) => u.username.toLowerCase() === ident || (u.email || '').toLowerCase() === ident)
    : null
  // Respon selalu generik: tidak membocorkan akun mana yang terdaftar.
  const genericMsg = 'Jika akun tersebut ada, tautan reset password telah dikirim ke email terdaftar. Cek kotak masuk dan folder spam Anda.'
  if (!user || !user.email || !emailConfigured()) {
    return res.json({ ok: true, message: genericMsg })
  }
  const last = resetThrottle.get(user.id) || 0
  if (Date.now() - last < RESET_THROTTLE_MS) {
    return res.status(429).json({ error: 'Email reset baru saja dikirim. Tunggu sebentar (maks. 1 email per menit) lalu coba lagi.' })
  }
  resetThrottle.set(user.id, Date.now())
  const token = crypto.randomBytes(32).toString('hex')
  user.resetTokenHash = tokenHash(token)
  user.resetExpires = Date.now() + RESET_TOKEN_TTL_MS
  await saveDB(db)
  try {
    await sendPasswordResetEmail({
      to: user.email,
      toName: user.name,
      resetUrl: `${appUrl()}/reset-password?token=${token}`,
      appUrl: appUrl(),
    })
    await logHistory(req, 'password_reset_requested', publicUser(user))
  } catch (e) {
    console.error('[ICPW] Kirim email reset password gagal:', e.message)
    // Jangan bocorkan kegagalan internal ke penanya asing.
    return res.json({ ok: true, message: genericMsg })
  }
  res.json({ ok: true, message: genericMsg })
})

// Cek kevalidan token reset (dipakai halaman ResetPassword untuk UX).
app.get('/api/auth/reset-password', async (req, res) => {
  const token = String(req.query.token || '')
  const th = tokenHash(token)
  const user = token && db.users.find((u) => u.resetTokenHash && crypto.timingSafeEqual(
    Buffer.from(u.resetTokenHash, 'hex'),
    Buffer.from(th, 'hex'),
  ))
  if (!user) return res.status(400).json({ error: 'Tautan reset tidak valid atau sudah pernah dipakai.', invalid: true })
  if (Date.now() > Number(user.resetExpires || 0)) {
    return res.status(400).json({ error: 'Tautan reset sudah kedaluwarsa. Minta tautan baru di halaman Lupa Password.', expired: true })
  }
  res.json({ ok: true, username: user.username, name: user.name })
})

app.post('/api/auth/reset-password', async (req, res) => {
  const { token, newPassword } = req.body || {}
  if (!newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: 'Password baru minimal 8 karakter.' })
  }
  const th = tokenHash(token || '')
  const user = (token || '') && db.users.find((u) => u.resetTokenHash && crypto.timingSafeEqual(
    Buffer.from(u.resetTokenHash, 'hex'),
    Buffer.from(th, 'hex'),
  ))
  if (!user) return res.status(400).json({ error: 'Tautan reset tidak valid atau sudah pernah dipakai.', invalid: true })
  if (Date.now() > Number(user.resetExpires || 0)) {
    return res.status(400).json({ error: 'Tautan reset sudah kedaluwarsa. Minta tautan baru di halaman Lupa Password.', expired: true })
  }
  user.passwordHash = await hashPassword(String(newPassword))
  user.resetTokenHash = null
  user.resetExpires = null
  // Cabut semua sesi: paksa login ulang dengan password baru di semua perangkat.
  db.sessions = db.sessions.filter((s) => s.userId !== user.id)
  await saveDB(db)
  resetThrottle.delete(user.id)
  await logHistory(req, 'password_reset', publicUser(user))
  res.json({ ok: true, message: 'Password berhasil diubah. Silakan login dengan password baru Anda.' })
})


app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {}
  const user = db.users.find((u) => u.username.toLowerCase() === String(username || '').trim().toLowerCase())
  const ok = user && await verifyPassword(String(password || ''), user.passwordHash)
  if (!ok) {
    await logHistory(req, 'login_failed', { username: String(username || ''), name: user?.name || '' })
    return res.status(401).json({ error: 'Username atau password salah.' })
  }
  if (user.verified === false) {
    await logHistory(req, 'login_blocked_unverified', publicUser(user))
    return res.status(403).json({
      error: 'Akun Anda belum terverifikasi. Cek email Anda untuk tautan verifikasi.',
      needsVerification: true,
      username: user.username,
    })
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
  const { name, username, password, email } = req.body || {}
  const err = validateCredentials({ name, username, password, email })
  if (err) return res.status(400).json({ error: err })
  const uname = String(username).trim().toLowerCase()
  const mail = String(email).trim().toLowerCase()
  if (db.users.some((u) => u.username.toLowerCase() === uname)) {
    return res.status(409).json({ error: 'Username sudah digunakan.' })
  }
  if (db.users.some((u) => (u.email || '').toLowerCase() === mail)) {
    return res.status(409).json({ error: 'Email sudah dipakai akun lain.' })
  }
  const user = {
    id: crypto.randomUUID(),
    name: String(name).trim(),
    username: String(username).trim(),
    email: mail,
    passwordHash: await hashPassword(String(password)),
    role: 'Admin',
    verified: !emailConfigured(), // tanpa email terkonfigurasi tidak ada cara memverifikasi: langsung aktif
    verificationToken: null,
    verificationExpires: null,
    createdAt: new Date().toISOString(),
  }
  let rawVerificationToken = null
  if (emailConfigured()) {
    rawVerificationToken = crypto.randomBytes(32).toString('hex')
    user.verificationToken = tokenHash(rawVerificationToken)
    user.verificationExpires = Date.now() + VERIFY_TOKEN_TTL_MS
  }
  db.users.push(user)
  await saveDB(db)
  await logHistory(req, 'user_created', publicUser(user))
  if (emailConfigured()) {
    try {
      await sendVerificationEmail({
        to: user.email,
        toName: user.name,
        verifyUrl: verifyUrl(rawVerificationToken),
        appUrl: appUrl(),
      })
      return res.status(201).json({ user: publicUser(user), emailSent: true, message: `Akun dibuat. Email verifikasi dikirim ke ${user.email}.` })
    } catch (e) {
      console.error('[ICPW] Email verifikasi (admin-created) gagal:', e.message)
      return res.status(201).json({ user: publicUser(user), emailSent: false, warning: `Akun dibuat, tetapi email verifikasi gagal dikirim: ${e.message}` })
    }
  }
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

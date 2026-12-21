import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import './env.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'icpw-data') : path.join(__dirname, 'data')
const DB_PATH = process.env.ICPW_DB_PATH || path.join(DATA_DIR, 'db.json')

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
export const useSupabase = Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY) && process.env.ICPW_FORCE_FILE_DB !== '1'

export const supabase = useSupabase
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
  : null

const userToRow = (u) => ({
  id: u.id, name: u.name, username: u.username,
  email: u.email || '',
  password_hash: u.passwordHash,
  role: u.role || 'Admin',
  verified: u.verified !== false,
  verification_token: u.verificationToken || null,
  verification_expires: u.verificationExpires || null,
  reset_token_hash: u.resetTokenHash || null,
  reset_expires: u.resetExpires || null,
  created_at: u.createdAt || new Date().toISOString(),
})
const rowToUser = (r) => ({
  id: r.id, name: r.name, username: r.username,
  email: r.email || '',
  passwordHash: r.password_hash,
  role: r.role,
  // Baris lama tanpa kolom verified (null) dianggap sudah terverifikasi;
  // nilai eksplisit false = belum verifikasi.
  verified: r.verified === null || r.verified === undefined ? true : Boolean(r.verified),
  verificationToken: r.verification_token || null,
  verificationExpires: r.verification_expires ? Number(r.verification_expires) : null,
  resetTokenHash: r.reset_token_hash || null,
  resetExpires: r.reset_expires ? Number(r.reset_expires) : null,
  createdAt: r.created_at,
})
const newsToRow = (n) => ({ id: n.id, title: n.title, slug: n.slug, category: n.category, excerpt: n.excerpt, content: n.content, author: n.author, date: n.date, image: n.image || '', status: n.status, featured: Boolean(n.featured) })
const rowToNews = (r) => ({ ...r })
const msgToRow = (m) => ({ id: m.id, name: m.name, email: m.email, subject: m.subject, message: m.message, date: m.date })

function missingTablesError(err) {
  return new Error(
    'Tabel Supabase belum dibuat atau tidak dapat diakses. ' +
    'Jalankan supabase/schema.sql (database baru) atau supabase/verify_email_migration.sql (database lama) ' +
    'di Supabase Dashboard → SQL Editor, lalu mulai ulang server. ' +
    `Detail: ${err?.message || err}`
  )
}

const SNAPSHOT = Symbol('snapshot')
function takeSnapshot(db) {
  db[SNAPSHOT] = {
    users: new Set(db.users.map((u) => u.id)),
    news: new Set(db.news.map((n) => n.id)),
    messages: new Set(db.messages.map((m) => m.id)),
    sessions: new Set(db.sessions.map((s) => s.tokenHash)),
  }
  return db
}

async function loadFromSupabase(seedFactory) {
  const [usersRes, newsRes, messagesRes, sessionsRes] = await Promise.all([
    supabase.from('app_users').select('*'),
    supabase.from('news').select('*').order('date', { ascending: false }),
    supabase.from('messages').select('*').order('date', { ascending: false }),
    supabase.from('app_sessions').select('*'),
  ])
  for (const r of [usersRes, newsRes, messagesRes, sessionsRes]) {
    if (r.error) throw missingTablesError(r.error)
  }
  let db = {
    users: (usersRes.data || []).map(rowToUser),
    news: newsRes.data || [],
    messages: messagesRes.data || [],
    sessions: (sessionsRes.data || []).map((s) => ({ tokenHash: s.token_hash, userId: s.user_id, expiresAt: Number(s.expires_at) })),
  }
  if (!db.users.length && !db.news.length && !db.messages.length) {
    db = await seedFactory()
    await saveToSupabase(db)
  }
  return takeSnapshot(db)
}

async function saveToSupabase(db) {
  // Diff-based sync: upsert current rows and delete only rows that were present
  // in the snapshot taken at load time but are now gone (intentional deletions).
  // Rows added concurrently by other requests/instances are never wiped.
  const snap = db[SNAPSHOT] || { users: new Set(), news: new Set(), messages: new Set(), sessions: new Set() }
  const gone = (snapSet, currentIds) => [...snapSet].filter((id) => !currentIds.has(id))

  const upserts = []
  if (db.users.length) upserts.push(supabase.from('app_users').upsert(db.users.map(userToRow), { onConflict: 'id' }))
  if (db.news.length) upserts.push(supabase.from('news').upsert(db.news.map(newsToRow), { onConflict: 'id' }))
  if (db.messages.length) upserts.push(supabase.from('messages').upsert(db.messages.map(msgToRow), { onConflict: 'id' }))
  if (db.sessions.length) upserts.push(supabase.from('app_sessions').upsert(db.sessions.map((s) => ({ token_hash: s.tokenHash, user_id: s.userId, expires_at: s.expiresAt })), { onConflict: 'token_hash' }))
  for (const op of upserts) {
    const { error } = await op
    if (error) throw new Error(`Gagal menyimpan ke Supabase: ${error.message}`)
  }

  const deletions = []
  const goneSessions = gone(snap.sessions, new Set(db.sessions.map((s) => s.tokenHash)))
  if (goneSessions.length) deletions.push(supabase.from('app_sessions').delete().in('token_hash', goneSessions))
  const goneNews = gone(snap.news, new Set(db.news.map((n) => n.id)))
  if (goneNews.length) deletions.push(supabase.from('news').delete().in('id', goneNews))
  const goneMessages = gone(snap.messages, new Set(db.messages.map((m) => m.id)))
  if (goneMessages.length) deletions.push(supabase.from('messages').delete().in('id', goneMessages))
  const goneUsers = gone(snap.users, new Set(db.users.map((u) => u.id)))
  if (goneUsers.length) deletions.push(supabase.from('app_users').delete().in('id', goneUsers))
  for (const op of deletions) {
    const { error } = await op
    if (error) throw new Error(`Gagal menghapus dari Supabase: ${error.message}`)
  }

  takeSnapshot(db)
}

let fileDbCache = null

function loadFromFile_sync() {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  if (fs.existsSync(DB_PATH)) return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'))
  return null
}

function saveToFile(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  const tmp = `${DB_PATH}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2))
  fs.renameSync(tmp, DB_PATH)
}

/**
 * Load the whole app state. `seedFactory` (async) returns the initial db
 * used when the store is empty (first run).
 */
export async function loadDB(seedFactory) {
  let db
  if (useSupabase) {
    db = await loadFromSupabase(seedFactory)
  } else {
    db = loadFromFile_sync()
    if (!db) {
      db = await seedFactory()
      saveToFile(db)
    }
    fileDbCache = db
  }
  db.history ??= []
  const now = Date.now()
  const before = db.sessions.length
  db.sessions = db.sessions.filter((s) => s.expiresAt > now)
  if (db.sessions.length !== before) await saveDB(db)
  return db
}

export async function saveDB(db) {
  if (useSupabase) return saveToSupabase(db)
  fileDbCache = db
  return saveToFile(db)
}

// ---------- login history (audit log) ----------
const historyRowToEntry = (r) => ({
  id: r.id, username: r.username || '', name: r.name || '', action: r.action,
  ip: r.ip || '', userAgent: r.user_agent || '', createdAt: r.created_at,
})

export async function recordLoginHistory(entry) {
  if (useSupabase) {
    const { error } = await supabase.from('login_history').insert({
      id: entry.id, username: entry.username || '', name: entry.name || '', action: entry.action,
      ip: entry.ip || '', user_agent: entry.userAgent || '', created_at: entry.createdAt,
    })
    if (error) throw new Error(`login_history insert: ${error.message}`)
    return
  }
  const cur = fileDbCache || loadFromFile_sync()
  if (!cur) return
  cur.history ??= []
  cur.history.unshift({ ...entry })
  fileDbCache = cur
  saveToFile(cur)
}

export async function getLoginHistory(limit = 200) {
  if (useSupabase) {
    const { data, error } = await supabase
      .from('login_history')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)
    if (error) throw new Error(`login_history select: ${error.message}`)
    return (data || []).map(historyRowToEntry)
  }
  const cur = fileDbCache || loadFromFile_sync()
  return ((cur?.history) || []).slice(0, limit)
}

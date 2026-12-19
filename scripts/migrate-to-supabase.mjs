// Migrate server/data/db.json -> Supabase tables (app_users, news, messages).
// Usage:  npm run migrate:supabase
// Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env (see .env.example)
// and the tables from supabase/schema.sql already created.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import '../server/env.js'
import { seedNews, seedMessages } from '../src/data/seed.js'
import { hashPassword } from '../server/password.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const url = process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceKey) {
  console.error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum terisi di .env')
  process.exit(1)
}
const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

const dbPath = path.join(root, 'server', 'data', 'db.json')
let source
if (fs.existsSync(dbPath)) {
  source = JSON.parse(fs.readFileSync(dbPath, 'utf8'))
  console.log(`Sumber: ${dbPath} (${source.users?.length || 0} user, ${source.news?.length || 0} berita, ${source.messages?.length || 0} pesan)`)
} else {
  console.log('db.json tidak ditemukan — memakai data contoh (seed) + akun demo admin/icpw2026.')
  source = {
    users: [{
      id: 'admin-demo',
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
}

// Probe tables first (clear message if schema belum dijalankan)
const probe = await supabase.from('app_users').select('id').limit(1)
if (probe.error) {
  console.error('Tabel belum siap:', probe.error.message)
  console.error('Jalankan supabase/schema.sql di Supabase Dashboard → SQL Editor, lalu ulangi script ini.')
  process.exit(1)
}

async function upsert(table, rows, label) {
  if (!rows.length) { console.log(`${label}: kosong, dilewati`); return }
  const { error } = await supabase.from(table).upsert(rows, { onConflict: 'id' })
  if (error) { console.error(`${label} GAGAL:`, error.message); process.exit(1) }
  console.log(`${label}: ${rows.length} baris ter-migrasi`)
}

await upsert('app_users', (source.users || []).map((u) => ({
  id: u.id, name: u.name, username: u.username, password_hash: u.passwordHash, role: u.role || 'Admin', created_at: u.createdAt || new Date().toISOString(),
})), 'app_users')

await upsert('news', (source.news || []).map((n) => ({
  id: n.id, title: n.title, slug: n.slug, category: n.category, excerpt: n.excerpt, content: n.content,
  author: n.author, date: n.date, image: n.image || '', status: n.status, featured: Boolean(n.featured),
})), 'news')

await upsert('messages', (source.messages || []).map((m) => ({
  id: m.id, name: m.name, email: m.email, subject: m.subject, message: m.message, date: m.date,
})), 'messages')

// Sesi lama sengaja tidak dimigrasi — semua admin login ulang.
console.log('Selesai. Sesi lama tidak ikut dipindahkan (login ulang diperlukan).')

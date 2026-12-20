# ICPW — Indonesian Civilian Police Watch

Website organisasi press kepolisian dengan jiwa patriot, dilengkapi CMS admin untuk pengisian dan pengelolaan berita.

## Menjalankan (dengan backend API)

Data akun, berita, dan pesan disimpan di **server** (bukan `localStorage` browser).
Jalankan dua proses dalam dua terminal:

```powershell
# Terminal 1 — backend API (port 3001)
npm.cmd install
npm.cmd run server

# Terminal 2 — frontend Vite (port 5173, otomatis proxy /api ke backend)
npm.cmd run dev
```

Buka http://localhost:5173

Atau mode satu server (setelah `npm run build`): `npm run start` — frontend `dist/` + API dalam satu port.

## Akun Admin

- Buat akun lewat halaman **Login → Buat akun admin** (`/register`), atau lewat menu **Kelola Admin** di dashboard. Registrasi wajib verifikasi email sebelum bisa login.
- Lupa password: klik **Lupa password?** di halaman login — tautan reset dikirim ke email terdaftar (berlaku 1 jam).
- Password disimpan ter-hash (scrypt + salt) di server; sesi memakai cookie `httpOnly`.
- Tambah/edit berita wajib login (route admin terproteksi).

## Riwayat Login & Notifikasi Telegram

- Setiap register, login berhasil/gagal, logout, ganti password, tambah/hapus admin dicatat ke tabel `login_history` di Supabase dan tampil di dashboard **Riwayat Login** (`/admin/riwayat`). Password tidak pernah dicatat.
- Aktifkan tabelnya dengan menjalankan `supabase/login_history.sql` di Supabase Dashboard → SQL Editor (sekali saja).
- Salinan real-time ke Telegram (opsional): buat bot via @BotFather, chat bot Anda sekali, lalu isi di `.env` lokal dan Vercel Environment Variables (jangan commit token):

  ```
  TELEGRAM_BOT_TOKEN=<token dari BotFather>
  TELEGRAM_CHAT_ID=<chat id Anda>
  ```

## Verifikasi Email (Brevo)

Registrasi akun admin baru (via `/register` atau menu **Kelola Admin**) wajib verifikasi email sebelum bisa login:

1. Punya API key Brevo (gratis 300 email/hari): Brevo Dashboard → **SMTP & API** → **API Keys**.
2. Verifikasi alamat/domain pengirim di Brevo → **Senders & IP** → **Senders** (mis. `icpw@domain-anda.com`).
3. Isi di `.env` lokal **dan** Vercel → Settings → Environment Variables:

  ```
  BREVO_API_KEY=xkeysib-...
  BREVO_SENDER_NAME=ICPW
  BREVO_SENDER_EMAIL=icpw@domain-anda.com
  APP_URL=https://icpw.vercel.app
  ```

4. **Database yang sudah berjalan**: jalankan `supabase/verify_email_migration.sql` sekali di SQL Editor (menambah kolom `email`, `verified`, `verification_token`, `verification_expires` di `app_users`). Admin lama otomatis dianggap terverifikasi.
5. Alur: registrasi → email berisi tautan `/verify?token=...` (berlaku 48 jam) → klik → login. Bila email tidak sampai, tombol **Kirim Ulang Email Verifikasi** tersedia di halaman login dan register.
6. Jika `BREVO_API_KEY` tidak diatur, registrasi publik ditolak dengan pesan jelas, dan admin yang dibuat lewat dashboard langsung aktif tanpa verifikasi.

## Lupa Password

- Halaman **/lupa-password**: user isi username atau email → server kirim tautan reset ke email terdaftar (berlaku 1 jam, sekali pakai).
- Respon selalu generik (tidak membocorkan akun terdaftar). Throttle 1 email/menit per akun.
- Setelah password baru disimpan: token dihapus, **semua sesi user dicabut** (wajib login ulang di semua perangkat).
- Database lama: jalankan `supabase/reset_password_migration.sql` sekali (kolom `reset_token_hash`, `reset_expires`).

> Catatan: di Vercel serverless, `db.json` lokal tidak persisten — pastikan `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` terisi agar akun/verifikasi tersimpan permanen.

## Deploy Vercel

- `vercel.json` sudah mengatur rewrite `/api/*` ke fungsi serverless (`api/index.js`) dan fallback SPA.
- Catatan: penyimpanan file JSON di `server/data/db.json` cocok untuk lokal. Untuk produksi persisten di Vercel, ganti lapisan `server/app.js` (`loadDB/saveDB`) dengan Supabase/Postgres — skema siap pakai ada di `supabase/schema.sql`.

## Fitur

- Beranda patriotik, Tentang, Berita, Detail Berita, Kegiatan & Galeri, Kontak
- Kategori berita: **Berita Utama**, **Kegiatan**, **Opini**
- Admin CMS: dashboard, tambah/edit/hapus berita, draft/publish, pesan masuk, kelola admin, riwayat login
- Verifikasi email registrasi via Brevo (akun baru wajib verifikasi sebelum login)
- Pencarian & filter kategori berita

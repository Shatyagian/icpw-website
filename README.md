# ICPW — Indonesian Civilian Police Watch

Website organisasi press kepolisian dengan jiwa patriot, dilengkapi CMS admin untuk pengisian dan pengelolaan berita.

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:5173

## Login Admin (Demo)

- **Username:** `admin`
- **Password:** `icpw2026`

> Demo client-side memakai `localStorage`. Untuk produksi, hubungkan ke backend/database (mis. Supabase/Firebase).

## Fitur

- Beranda patriotik, Tentang, Berita, Detail Berita, Kegiatan & Galeri, Kontak
- Kategori berita: **Berita Utama**, **Kegiatan**, **Opini**
- Admin CMS: dashboard, tambah/edit/hapus berita, draft/publish, pesan masuk
- Pencarian & filter kategori berita

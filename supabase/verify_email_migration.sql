-- ICPW — Migrasi verifikasi email (Brevo) untuk database yang SUDAH berjalan.
-- Jalankan SEKALI di Supabase Dashboard > SQL Editor bila tabel app_users sudah ada.
-- (Untuk database baru, cukup jalankan schema.sql — sudah termasuk kolom-kolom ini.)

-- Kolom email + status verifikasi pada app_users
alter table public.app_users
  add column if not exists email text not null default '',
  add column if not exists verified boolean not null default true,
  add column if not exists verification_token text,
  add column if not exists verification_expires bigint;

-- Admin lama dianggap sudah terverifikasi (default true di atas).
-- Registrasi baru otomatis di-set verified = false oleh server.

create index if not exists app_users_email_idx on public.app_users (lower(email));

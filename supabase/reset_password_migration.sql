-- ICPW — Migrasi fitur Lupa Password untuk database yang SUDAH berjalan.
-- Jalankan SEKALI di Supabase Dashboard > SQL Editor bila tabel app_users sudah ada.
-- (Untuk database baru, cukup jalankan schema.sql — sudah termasuk kolom-kolom ini.)

alter table public.app_users
  add column if not exists reset_token_hash text,
  add column if not exists reset_expires bigint;

-- Token disimpan ter-hash (sha256) oleh server; masa berlaku 1 jam.

-- ICPW — Supabase schema (persistent store for the Express backend)
-- Jalankan SEKALI di Supabase Dashboard > SQL Editor > New query > Run.
-- Backend mengakses tabel ini dengan service_role key (server-only, bypass RLS).
-- RLS tetap DINYALAKAN tanpa policy publik: anon/authenticated tidak bisa membaca
-- tabel-tabel ini langsung lewat REST API. Password admin ter-hash (scrypt) di app_users.

-- Bersihkan skema lama (versi profiles/Supabase Auth) bila ada — project ini khusus ICPW.
drop table if exists public.profiles cascade;
drop table if exists public.news cascade;
drop table if exists public.messages cascade;

create table if not exists public.app_users (
  id text primary key,
  name text not null,
  username text unique not null,
  email text not null default '',
  password_hash text not null,
  role text not null default 'Admin',
  verified boolean not null default true,
  verification_token text,
  verification_expires bigint,
  reset_token_hash text,
  reset_expires bigint,
  created_at timestamptz not null default now()
);

create table if not exists public.app_sessions (
  token_hash text primary key,
  user_id text not null references public.app_users (id) on delete cascade,
  expires_at bigint not null
);

create table if not exists public.news (
  id text primary key,
  title text not null,
  slug text unique not null,
  category text not null default 'Berita Utama',
  excerpt text not null default '',
  content text not null default '',
  author text not null default 'Redaksi ICPW',
  date text not null default '',
  image text default '',
  status text not null default 'draft',
  featured boolean not null default false
);

create table if not exists public.messages (
  id text primary key,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  date text not null default ''
);

create index if not exists app_users_username_idx on public.app_users (lower(username));
create index if not exists app_users_email_idx on public.app_users (lower(email));
create index if not exists news_slug_idx on public.news (slug);
create index if not exists news_status_idx on public.news (status);

create table if not exists public.login_history (
  id text primary key,
  username text not null default '',
  name text not null default '',
  action text not null,
  ip text not null default '',
  user_agent text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists login_history_created_idx on public.login_history (created_at desc);
create index if not exists login_history_username_idx on public.login_history (lower(username));
create index if not exists login_history_action_idx on public.login_history (action);

alter table public.app_users enable row level security;
alter table public.login_history enable row level security;
alter table public.app_sessions enable row level security;
alter table public.news enable row level security;
alter table public.messages enable row level security;
-- Sengaja TANPA policy untuk anon/authenticated: hanya service_role (backend) yang mengakses.

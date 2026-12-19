-- ICPW — Supabase schema (production persistence)
-- Run this in Supabase Dashboard > SQL Editor after creating a project.
-- Auth users are created in Authentication > Users (sign-up publik dimatikan).
-- Passwords are hashed & managed by Supabase Auth — never stored here in plain text.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  username text unique,
  role text not null default 'Admin' check (role in ('Admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  category text not null check (category in ('Berita Utama', 'Kegiatan', 'Opini')),
  excerpt text not null default '',
  content text not null default '',
  author text not null default 'Redaksi ICPW',
  date date not null default current_date,
  image text default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists news_status_date_idx on public.news (status, date desc);
create index if not exists news_slug_idx on public.news (slug);

-- Helper: true if the signed-in user has an Admin profile (security definer avoids RLS recursion)
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'Admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.news enable row level security;
alter table public.messages enable row level security;

-- profiles: admin manages them; a user may read their own profile
drop policy if exists "profiles admin all" on public.profiles;
create policy "profiles admin all" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "profiles own read" on public.profiles;
create policy "profiles own read" on public.profiles
  for select using (auth.uid() = id);

-- news: public reads published; admin full access
drop policy if exists "news public read published" on public.news;
create policy "news public read published" on public.news
  for select using (status = 'published' or public.is_admin());

drop policy if exists "news admin write" on public.news;
create policy "news admin write" on public.news
  for insert with check (public.is_admin());

drop policy if exists "news admin update" on public.news;
create policy "news admin update" on public.news
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "news admin delete" on public.news;
create policy "news admin delete" on public.news
  for delete using (public.is_admin());

-- messages: anyone (anon) may submit; only admin may read/delete
drop policy if exists "messages public insert" on public.messages;
create policy "messages public insert" on public.messages
  for insert with check (true);

drop policy if exists "messages admin read" on public.messages;
create policy "messages admin read" on public.messages
  for select using (public.is_admin());

drop policy if exists "messages admin delete" on public.messages;
create policy "messages admin delete" on public.messages
  for delete using (public.is_admin());

-- After creating an auth user in the dashboard, create its profile:
-- insert into public.profiles (id, name, username, role)
-- values ('<auth-user-uuid>', 'Nama Admin', 'username', 'Admin');

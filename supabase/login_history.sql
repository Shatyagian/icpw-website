-- ICPW — Login history / audit log
-- Jalankan SEKALI di Supabase Dashboard > SQL Editor > New query > Run.
-- Backend menulis ke tabel ini dengan service_role key; RLS aktif tanpa policy
-- publik sehingga anon/authenticated tidak bisa membaca langsung lewat REST API.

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

alter table public.login_history enable row level security;
-- Sengaja TANPA policy untuk anon/authenticated: hanya service_role (backend) yang mengakses.

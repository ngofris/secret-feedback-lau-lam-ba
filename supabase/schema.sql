create extension if not exists pgcrypto;

create table if not exists public.host_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  team text,
  access_code text not null unique check (access_code ~ '^[0-9]{6}$'),
  access_code_hash text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null unique references public.members(id) on delete cascade,
  strengths text not null default '',
  improvements text not null default '',
  peer_feedback text not null default '',
  closing_note text not null default '',
  updated_at timestamptz not null default now()
);
create table if not exists public.view_logs (
  id bigint generated always as identity primary key,
  member_id uuid not null references public.members(id) on delete cascade,
  viewed_at timestamptz not null default now()
);
create table if not exists public.lookup_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  attempted_at timestamptz not null default now()
);
create index if not exists lookup_attempts_ip_time_idx on public.lookup_attempts(ip_hash, attempted_at desc);

alter table public.host_admins enable row level security;
alter table public.members enable row level security;
alter table public.feedbacks enable row level security;
alter table public.view_logs enable row level security;
alter table public.lookup_attempts enable row level security;

create or replace function public.is_feedback_host()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.host_admins h where h.user_id = (select auth.uid())); $$;
revoke all on function public.is_feedback_host() from public;
grant execute on function public.is_feedback_host() to authenticated;

drop policy if exists "host can read own admin row" on public.host_admins;
create policy "host can read own admin row" on public.host_admins for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "host manages members" on public.members;
create policy "host manages members" on public.members for all to authenticated using ((select public.is_feedback_host())) with check ((select public.is_feedback_host()));
drop policy if exists "host manages feedback" on public.feedbacks;
create policy "host manages feedback" on public.feedbacks for all to authenticated using ((select public.is_feedback_host())) with check ((select public.is_feedback_host()));
drop policy if exists "host reads view logs" on public.view_logs;
create policy "host reads view logs" on public.view_logs for select to authenticated using ((select public.is_feedback_host()));

revoke all on public.host_admins from anon, authenticated;
grant select on public.host_admins to authenticated;
revoke all on public.members from anon, authenticated;
grant select, insert, update, delete on public.members to authenticated;
revoke all on public.feedbacks from anon, authenticated;
grant select, insert, update, delete on public.feedbacks to authenticated;
revoke all on public.view_logs from anon, authenticated;
grant select on public.view_logs to authenticated;
revoke all on public.lookup_attempts from anon, authenticated;

-- SkillBridge database schema
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.

-- One row per student: their latest background.
create table if not exists public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  coursework  text not null default '',
  skills      text not null default '',
  experience  text not null default '',
  updated_at  timestamptz not null default now()
);

-- One row per job comparison.
create table if not exists public.analyses (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users (id) on delete cascade,
  job_title        text not null,
  company          text,
  job_description  text not null,
  profile_snapshot jsonb not null,
  match_score      int not null check (match_score between 0 and 100),
  result           jsonb not null,
  created_at       timestamptz not null default now()
);

create index if not exists analyses_user_created_idx
  on public.analyses (user_id, created_at desc);

-- Row Level Security: each student can only see and change their own rows.
alter table public.profiles enable row level security;
alter table public.analyses enable row level security;

drop policy if exists "Own profile" on public.profiles;
create policy "Own profile" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Own analyses" on public.analyses;
create policy "Own analyses" on public.analyses
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

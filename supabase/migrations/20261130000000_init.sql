-- SkillBridge database schema.
--
-- Apply it ONE of these ways:
--   a) Supabase dashboard -> SQL Editor -> New query -> paste this file -> Run
--   b) Supabase CLI: `supabase link --project-ref <ref>` then `supabase db push`
--
-- Security model: the browser only ever has the public anon key. Every table has
-- Row Level Security, and policies only let a signed-in user touch rows where
-- user_id = auth.uid(). Anonymous (signed-out) requests can read or write nothing.

-- 1. Student profile: one row per user, their latest background.
create table if not exists public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  coursework  text not null default '' check (char_length(coursework) <= 4000),
  skills      text not null default '' check (char_length(skills) <= 3000),
  experience  text not null default '' check (char_length(experience) <= 6000),
  updated_at  timestamptz not null default now()
);

-- 2-5. One row per completed analysis.
create table if not exists public.analyses (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  job_title        text not null check (char_length(job_title) between 1 and 120),
  company          text check (char_length(company) <= 120),
  job_description  text not null check (char_length(job_description) <= 15000),
  profile_snapshot jsonb not null,   -- the profile as it was when this analysis ran
  match_score      int not null check (match_score between 0 and 100),
  result           jsonb not null,   -- validated AI output (see lib/schema.ts AnalysisResult)
  created_at       timestamptz not null default now()
);

create index if not exists analyses_user_created_idx
  on public.analyses (user_id, created_at desc);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.analyses enable row level security;

-- Signed-out visitors get no table access at all (RLS would also block them).
revoke all on public.profiles from anon;
revoke all on public.analyses from anon;

drop policy if exists "Own profile" on public.profiles;
create policy "Own profile" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Analyses are immutable once saved: students can create, read, and delete their own, not edit them.
drop policy if exists "Own analyses" on public.analyses;
drop policy if exists "Read own analyses" on public.analyses;
drop policy if exists "Insert own analyses" on public.analyses;
drop policy if exists "Delete own analyses" on public.analyses;

create policy "Read own analyses" on public.analyses
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Insert own analyses" on public.analyses
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Delete own analyses" on public.analyses
  for delete to authenticated
  using ((select auth.uid()) = user_id);

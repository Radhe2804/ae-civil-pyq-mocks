-- AE Civil PYQ Mock Suite — Multi-user Auth & Cloud Sync Schema
-- All tables prefixed with `mock_` to avoid colliding with other project tables.
-- RLS uses `(select auth.uid()) = user_id` with `TO authenticated` for security + initPlan speed.

create or replace function public.mock_set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Per-user mock attempt state & scores
create table if not exists public.mock_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  mock_key text not null,
  answers jsonb not null default '{}'::jsonb,
  marked jsonb not null default '[]'::jsonb,
  remaining integer not null default 0,
  mode text not null default 'exam' check (mode in ('exam', 'practice')),
  neg boolean not null default false,
  locked boolean not null default false,
  paused boolean not null default false,
  current_idx integer not null default 0,
  correct integer not null default 0,
  wrong integer not null default 0,
  attempted integer not null default 0,
  score numeric(6, 2) not null default 0,
  total_questions integer not null default 0,
  submitted_at timestamptz,
  opened_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, mock_key)
);

create index if not exists mock_attempts_user_opened_idx
  on public.mock_attempts (user_id, opened_at desc);

alter table public.mock_attempts enable row level security;

revoke all on table public.mock_attempts from anon, public;
grant select, insert, update, delete on table public.mock_attempts to authenticated;

drop policy if exists "Users read own mock attempts" on public.mock_attempts;
create policy "Users read own mock attempts"
  on public.mock_attempts for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own mock attempts" on public.mock_attempts;
create policy "Users insert own mock attempts"
  on public.mock_attempts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own mock attempts" on public.mock_attempts;
create policy "Users update own mock attempts"
  on public.mock_attempts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own mock attempts" on public.mock_attempts;
create policy "Users delete own mock attempts"
  on public.mock_attempts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists mock_attempts_set_updated_at on public.mock_attempts;
create trigger mock_attempts_set_updated_at
  before update on public.mock_attempts
  for each row execute function public.mock_set_updated_at();

-- 2. Per-user bookmarked questions
create table if not exists public.mock_bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  mock_key text not null,
  q_idx integer not null check (q_idx >= 0),
  q_number integer,
  stem text not null default '',
  subject text not null default '',
  topic_tag text not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, mock_key, q_idx)
);

alter table public.mock_bookmarks enable row level security;

revoke all on table public.mock_bookmarks from anon, public;
grant select, insert, update, delete on table public.mock_bookmarks to authenticated;

drop policy if exists "Users read own mock bookmarks" on public.mock_bookmarks;
create policy "Users read own mock bookmarks"
  on public.mock_bookmarks for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own mock bookmarks" on public.mock_bookmarks;
create policy "Users insert own mock bookmarks"
  on public.mock_bookmarks for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own mock bookmarks" on public.mock_bookmarks;
create policy "Users update own mock bookmarks"
  on public.mock_bookmarks for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own mock bookmarks" on public.mock_bookmarks;
create policy "Users delete own mock bookmarks"
  on public.mock_bookmarks for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Per-user display & layout preferences
create table if not exists public.mock_user_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark', 'light', 'sepia')),
  layout text not null default 'auto' check (layout in ('auto', 'split', 'focus', 'paper')),
  font_size integer not null default 16 check (font_size between 14 and 21),
  pal_side text not null default 'right' check (pal_side in ('left', 'right')),
  show_source_in_exam boolean not null default true,
  auto_advance boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.mock_user_prefs enable row level security;

revoke all on table public.mock_user_prefs from anon, public;
grant select, insert, update, delete on table public.mock_user_prefs to authenticated;

drop policy if exists "Users read own mock prefs" on public.mock_user_prefs;
create policy "Users read own mock prefs"
  on public.mock_user_prefs for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own mock prefs" on public.mock_user_prefs;
create policy "Users insert own mock prefs"
  on public.mock_user_prefs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own mock prefs" on public.mock_user_prefs;
create policy "Users update own mock prefs"
  on public.mock_user_prefs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own mock prefs" on public.mock_user_prefs;
create policy "Users delete own mock prefs"
  on public.mock_user_prefs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists mock_user_prefs_set_updated_at on public.mock_user_prefs;
create trigger mock_user_prefs_set_updated_at
  before update on public.mock_user_prefs
  for each row execute function public.mock_set_updated_at();

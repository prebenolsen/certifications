-- Certifications learning platform — lesson time
-- Run after 01_schema.sql and 02_policies.sql. **Safe to re-run**, like 03.
--
-- One row per (user, certification, lesson): active seconds spent the first time
-- through the lesson. The module timer compares it with the estimated time.
--
-- Deliberately separate from certifications_lesson_progress: the app has to keep
-- syncing lesson progress on a project where this file has not been run, and a
-- missing column in that table would make every progress read fail.

create table if not exists public.certifications_lesson_time (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  cert_id text not null,
  lesson_id text not null,
  seconds integer not null default 0,
  updated_at timestamptz not null default now(),
  -- The app upserts on this key (onConflict: user_id,cert_id,lesson_id).
  unique (user_id, cert_id, lesson_id)
);

alter table public.certifications_lesson_time enable row level security;

drop policy if exists "certifications_lesson_time_select_own"
  on public.certifications_lesson_time;
create policy "certifications_lesson_time_select_own"
  on public.certifications_lesson_time for select
  using (auth.uid() = user_id);

drop policy if exists "certifications_lesson_time_insert_own"
  on public.certifications_lesson_time;
create policy "certifications_lesson_time_insert_own"
  on public.certifications_lesson_time for insert
  with check (auth.uid() = user_id);

drop policy if exists "certifications_lesson_time_update_own"
  on public.certifications_lesson_time;
create policy "certifications_lesson_time_update_own"
  on public.certifications_lesson_time for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "certifications_lesson_time_delete_own"
  on public.certifications_lesson_time;
create policy "certifications_lesson_time_delete_own"
  on public.certifications_lesson_time for delete
  using (auth.uid() = user_id);

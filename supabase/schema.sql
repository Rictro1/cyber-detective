-- ─────────────────────────────────────────────────────────────────────────────
-- Progress stats columns needed on public.users
-- Run this once in the Supabase SQL editor if the columns don't exist yet.
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.users
  add column if not exists xp                integer not null default 0,
  add column if not exists missions_completed integer not null default 0,
  add column if not exists streak             integer not null default 0;

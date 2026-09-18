-- Free-form markdown notes (FR-N1): standalone notes with full-text search.
-- Run after 0003_task_position.sql.

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '',
  content_md text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notes_user_updated_idx on public.notes (user_id, updated_at desc);

create trigger notes_set_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- Row-level security (NFR-8): users can only access their own rows.
alter table public.notes enable row level security;

create policy "notes select own" on public.notes
  for select using (user_id = auth.uid());
create policy "notes insert own" on public.notes
  for insert with check (user_id = auth.uid());
create policy "notes update own" on public.notes
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notes delete own" on public.notes
  for delete using (user_id = auth.uid());

-- Realtime (FR-A2): push changes to other devices.
alter publication supabase_realtime add table public.notes;

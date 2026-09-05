-- D12: explicit routine type with per-day check-off.
-- Run after 0001_init.sql.

alter table public.tasks
  add column type text not null default 'task' check (type in ('task', 'routine')),
  add column repeats public.recurrence_rule not null default 'none';

-- Routines must repeat; plain tasks never do.
alter table public.tasks
  add constraint routines_must_repeat check (type = 'task' or repeats <> 'none');

-- Per-day completion log for routines (✓ = "done today").
create table public.task_completions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  occurrence_date date not null,
  created_at timestamptz not null default now(),
  unique (task_id, occurrence_date)
);

create index task_completions_user_date_idx
  on public.task_completions (user_id, occurrence_date);

alter table public.task_completions enable row level security;

create policy "task_completions select own" on public.task_completions
  for select using (user_id = auth.uid());
create policy "task_completions insert own" on public.task_completions
  for insert with check (user_id = auth.uid());
create policy "task_completions update own" on public.task_completions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "task_completions delete own" on public.task_completions
  for delete using (user_id = auth.uid());

alter publication supabase_realtime add table public.task_completions;

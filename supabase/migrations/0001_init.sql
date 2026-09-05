-- Eisenhower Note — M1 initial schema
-- Per docs/DESIGN.md §5. Run with: supabase db push (or paste into the SQL editor).

create type public.task_status as enum ('open', 'in_progress', 'done', 'archived');
create type public.recurrence_rule as enum ('none', 'daily', 'weekly');

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  notes_md text,
  quadrant smallint not null default 0 check (quadrant between 0 and 4), -- 0 = inbox
  status public.task_status not null default 'open',
  deadline date,
  est_minutes smallint check (est_minutes is null or est_minutes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  color text,
  unique (user_id, name)
);

create table public.task_tags (
  task_id uuid not null references public.tasks (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (task_id, tag_id)
);

create table public.scheduled_blocks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null check (end_at > start_at),
  recurrence public.recurrence_rule not null default 'none',
  created_at timestamptz not null default now()
);

-- Indexes (DESIGN.md §5)
create index tasks_user_quadrant_status_idx on public.tasks (user_id, quadrant, status);
create index tasks_user_deadline_idx on public.tasks (user_id, deadline);
create index scheduled_blocks_user_start_idx on public.scheduled_blocks (user_id, start_at);

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- Row-level security (NFR-8): users can only access their own rows.
alter table public.tasks enable row level security;
alter table public.tags enable row level security;
alter table public.task_tags enable row level security;
alter table public.scheduled_blocks enable row level security;

create policy "tasks select own" on public.tasks
  for select using (user_id = auth.uid());
create policy "tasks insert own" on public.tasks
  for insert with check (user_id = auth.uid());
create policy "tasks update own" on public.tasks
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "tasks delete own" on public.tasks
  for delete using (user_id = auth.uid());

create policy "tags select own" on public.tags
  for select using (user_id = auth.uid());
create policy "tags insert own" on public.tags
  for insert with check (user_id = auth.uid());
create policy "tags update own" on public.tags
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "tags delete own" on public.tags
  for delete using (user_id = auth.uid());

-- task_tags rows are owned via their task; the join itself carries no user_id.
create policy "task_tags select own" on public.task_tags
  for select using (
    exists (select 1 from public.tasks t where t.id = task_id and t.user_id = auth.uid())
  );
create policy "task_tags insert own" on public.task_tags
  for insert with check (
    exists (select 1 from public.tasks t where t.id = task_id and t.user_id = auth.uid())
  );
create policy "task_tags update own" on public.task_tags
  for update using (
    exists (select 1 from public.tasks t where t.id = task_id and t.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.tasks t where t.id = task_id and t.user_id = auth.uid())
  );
create policy "task_tags delete own" on public.task_tags
  for delete using (
    exists (select 1 from public.tasks t where t.id = task_id and t.user_id = auth.uid())
  );

create policy "scheduled_blocks select own" on public.scheduled_blocks
  for select using (user_id = auth.uid());
create policy "scheduled_blocks insert own" on public.scheduled_blocks
  for insert with check (user_id = auth.uid());
create policy "scheduled_blocks update own" on public.scheduled_blocks
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "scheduled_blocks delete own" on public.scheduled_blocks
  for delete using (user_id = auth.uid());

-- Realtime (FR-A2): push changes to other devices.
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.scheduled_blocks;

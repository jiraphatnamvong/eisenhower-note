-- =============================================================================
-- Eisenhower Note — the whole database in one file (learning reference)
-- =============================================================================
--
-- This is what you get after running supabase/migrations/0001–0004 in order,
-- rewritten as a single script with extra comments. It is for reading and for
-- practising on a scratch database. The migrations stay the source of truth:
-- DON'T run this against the real project (every table already exists there).
--
-- Guide to go with it: docs/database/DATABASE.md
-- What the app does with these tables: docs/SPEC.md
--
-- Needs Supabase, because it uses:
--   • auth.users  — the table Supabase Auth keeps one row per account in
--   • auth.uid()  — "the id of the user making this request" (null if signed out)
--   • the supabase_realtime publication
-- A fresh Supabase project (or `supabase start` locally) has all three.
--
-- Contents
--   1. Enum types
--   2. Tables: tasks, scheduled_blocks, task_completions, notes, tags, task_tags
--   3. Indexes
--   4. updated_at trigger
--   5. Row Level Security (who may see and change which rows)
--   6. Realtime
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Enum types — a column that may only hold one of a fixed list of words
-- -----------------------------------------------------------------------------

-- Where a task is in its life. The app never loads 'archived' tasks again;
-- only export includes them (docs/SPEC.md, known problem 1).
create type public.task_status as enum ('open', 'in_progress', 'done', 'archived');

-- How often something repeats. Used by tasks.repeats (routines) and
-- scheduled_blocks.recurrence (calendar slots).
create type public.recurrence_rule as enum ('none', 'daily', 'weekly');


-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------

-- tasks — every task and routine the user has.
-- One row = one card on the matrix page.
create table public.tasks (
  id          uuid primary key default gen_random_uuid(),

  -- Owner. `default auth.uid()` means the app never sends user_id: Postgres
  -- fills it in from the signed-in user. Deleting the account deletes the tasks.
  user_id     uuid not null default auth.uid()
                references auth.users (id) on delete cascade,

  -- trim() stops a title that is only spaces from slipping through.
  title       text not null check (length(trim(title)) > 0),
  notes_md    text,                                   -- optional markdown body

  -- 0 = inbox (not sorted yet), 1 = Do, 2 = Schedule, 3 = Delegate, 4 = Delete
  quadrant    smallint not null default 0 check (quadrant between 0 and 4),
  status      public.task_status not null default 'open',
  deadline    date,                                   -- a calendar day, no time
  est_minutes smallint check (est_minutes is null or est_minutes > 0),

  -- 'task' = done once; 'routine' = repeats and is ticked off per day
  -- (the ticks live in task_completions).
  type        text not null default 'task' check (type in ('task', 'routine')),
  repeats     public.recurrence_rule not null default 'none',

  -- Drag-to-reorder order inside a quadrant. A decimal, so a card dropped
  -- between 1024 and 2048 gets 1536 and no other row has to change.
  position    double precision not null default 0,

  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),     -- kept fresh by a trigger (section 4)

  -- A rule that looks at two columns at once: a routine must repeat.
  constraint routines_must_repeat check (type = 'task' or repeats <> 'none')
);


-- scheduled_blocks — a task committed to a time slot on the calendar.
-- One task can have many blocks (e.g. "Write report" on Mon 9:00 and Wed 14:00).
create table public.scheduled_blocks (
  id          uuid primary key default gen_random_uuid(),

  -- Deleting the task deletes its blocks. Deleting a block leaves the task alone.
  task_id     uuid not null references public.tasks (id) on delete cascade,
  user_id     uuid not null default auth.uid()
                references auth.users (id) on delete cascade,

  -- timestamptz stores an exact moment (kept in UTC). The browser shows it in
  -- the user's local time.
  start_at    timestamptz not null,
  end_at      timestamptz not null check (end_at > start_at),

  -- 'daily' / 'weekly': ONE row stands for the whole series. The app works
  -- out each occurrence from start_at in the browser (src/lib/calendar.ts).
  recurrence  public.recurrence_rule not null default 'none',

  created_at  timestamptz not null default now()
);


-- task_completions — the tick log for routines: one row per routine per day
-- it was done. "Did I meditate on 2026-09-26?" = does a row exist?
create table public.task_completions (
  id              uuid primary key default gen_random_uuid(),
  task_id         uuid not null references public.tasks (id) on delete cascade,
  user_id         uuid not null default auth.uid()
                    references auth.users (id) on delete cascade,
  occurrence_date date not null,                      -- the user's local day
  created_at      timestamptz not null default now(),

  -- The same routine can't be ticked twice on the same day. This is also what
  -- lets the app upsert: a second tick just hits this and does nothing.
  unique (task_id, occurrence_date)
);


-- notes — free-form markdown notes, not linked to any task.
create table public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid()
                references auth.users (id) on delete cascade,
  title       text not null default '',               -- '' allowed: a new note starts blank
  content_md  text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);


-- tags — labels such as "work" or "home". No screen uses these yet. tags rows
-- are in the JSON export; task_tags rows are not.
create table public.tags (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null default auth.uid()
             references auth.users (id) on delete cascade,
  name     text not null check (length(trim(name)) > 0),
  color    text,

  -- Tag names are unique per user, not across everyone: you and I can both
  -- have a "work" tag.
  unique (user_id, name)
);


-- task_tags — a join table: many tasks ↔ many tags.
-- One row = "this task has this tag".
create table public.task_tags (
  task_id  uuid not null references public.tasks (id) on delete cascade,
  tag_id   uuid not null references public.tags (id)  on delete cascade,

  -- The pair is the primary key, so a task can't get the same tag twice.
  -- There is no user_id here; ownership comes from the task (see the policies).
  primary key (task_id, tag_id)
);


-- -----------------------------------------------------------------------------
-- 3. Indexes — let Postgres find rows without reading the whole table
-- -----------------------------------------------------------------------------
-- (Primary keys and unique constraints create their own indexes already.)

-- Built for "my open tasks in quadrant 2". Unused today: the app loads all
-- tasks and filters in the browser.
create index tasks_user_quadrant_status_idx on public.tasks (user_id, quadrant, status);

-- Built for "what's due or overdue". Unused today, for the same reason.
create index tasks_user_deadline_idx on public.tasks (user_id, deadline);

-- Calendar: "my blocks this week"
create index scheduled_blocks_user_start_idx on public.scheduled_blocks (user_id, start_at);

-- Routines: "which routines did I tick between Monday and Sunday"
create index task_completions_user_date_idx on public.task_completions (user_id, occurrence_date);

-- Notes list, newest edit first
create index notes_user_updated_idx on public.notes (user_id, updated_at desc);


-- -----------------------------------------------------------------------------
-- 4. updated_at trigger — Postgres stamps the time on every edit
-- -----------------------------------------------------------------------------
-- A trigger is a function Postgres runs by itself when something happens to a
-- row. With this one the app never has to remember to set updated_at.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();   -- `new` is the row as it will be saved
  return new;
end;
$$;

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create trigger notes_set_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();


-- -----------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
-- The browser talks to the database directly, using a public key. RLS is what
-- stops user A reading or editing user B's rows. Once RLS is on, a table
-- returns nothing and accepts nothing until a policy allows it.
--
--   using (...)       → which existing rows you may see / update / delete
--   with check (...)  → what a new or changed row must look like to be saved

alter table public.tasks            enable row level security;
alter table public.scheduled_blocks enable row level security;
alter table public.task_completions enable row level security;
alter table public.notes            enable row level security;
alter table public.tags             enable row level security;
alter table public.task_tags        enable row level security;

-- tasks
create policy "tasks select own" on public.tasks
  for select using (user_id = auth.uid());
create policy "tasks insert own" on public.tasks
  for insert with check (user_id = auth.uid());
create policy "tasks update own" on public.tasks
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "tasks delete own" on public.tasks
  for delete using (user_id = auth.uid());

-- scheduled_blocks
create policy "scheduled_blocks select own" on public.scheduled_blocks
  for select using (user_id = auth.uid());
create policy "scheduled_blocks insert own" on public.scheduled_blocks
  for insert with check (user_id = auth.uid());
create policy "scheduled_blocks update own" on public.scheduled_blocks
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "scheduled_blocks delete own" on public.scheduled_blocks
  for delete using (user_id = auth.uid());

-- task_completions
create policy "task_completions select own" on public.task_completions
  for select using (user_id = auth.uid());
create policy "task_completions insert own" on public.task_completions
  for insert with check (user_id = auth.uid());
create policy "task_completions update own" on public.task_completions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "task_completions delete own" on public.task_completions
  for delete using (user_id = auth.uid());

-- notes
create policy "notes select own" on public.notes
  for select using (user_id = auth.uid());
create policy "notes insert own" on public.notes
  for insert with check (user_id = auth.uid());
create policy "notes update own" on public.notes
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notes delete own" on public.notes
  for delete using (user_id = auth.uid());

-- tags
create policy "tags select own" on public.tags
  for select using (user_id = auth.uid());
create policy "tags insert own" on public.tags
  for insert with check (user_id = auth.uid());
create policy "tags update own" on public.tags
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "tags delete own" on public.tags
  for delete using (user_id = auth.uid());

-- task_tags has no user_id, so each policy asks: "is the task mine?"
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


-- -----------------------------------------------------------------------------
-- 6. Realtime — push changes to the user's other open devices
-- -----------------------------------------------------------------------------
-- Adding a table to this publication makes Supabase broadcast its inserts,
-- updates and deletes. The app hears them and refreshes. RLS still applies,
-- so each device only hears about its own user's rows.

alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.scheduled_blocks;
alter publication supabase_realtime add table public.task_completions;
alter publication supabase_realtime add table public.notes;

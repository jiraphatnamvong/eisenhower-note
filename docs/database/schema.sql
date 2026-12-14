-- =============================================================================
-- Eisenhower Note — the whole database in one file (learning reference)
-- =============================================================================
--
-- This is what you get after running supabase/migrations/0001–0007 in order,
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
--   • the `authenticated` role — the role every signed-in request runs as
--   • the supabase_realtime publication
-- A fresh Supabase project (or `supabase start` locally) has all of these.
--
-- Contents
--   1. Enum types
--   2. Tables: tasks, scheduled_blocks, task_completions, notes
--   3. Indexes
--   4. Triggers: updated_at, and ending a series when its task is done
--   5. Row Level Security (who may see and change which rows)
--   6. Realtime
--   7. import_backup — restoring a JSON backup
--   8. purge_stale_guests — deleting guest demo accounts after 7 days
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Enum types — a column that may only hold one of a fixed list of words
-- -----------------------------------------------------------------------------

-- Where a task is in its life. Done tasks leave the Matrix but can still be
-- found in search and reopened.
create type public.task_status as enum ('open', 'in_progress', 'done');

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

  -- 'none' = a one-off task, done once. 'daily' / 'weekly' = a ROUTINE:
  -- it repeats and is ticked off per day (the ticks live in task_completions).
  -- There is no separate "type" column: a routine is simply a task that repeats.
  repeats     public.recurrence_rule not null default 'none',

  -- Drag-to-reorder order inside a quadrant. A decimal, so a card dropped
  -- between 1024 and 2048 gets 1536 and no other row has to change.
  position    double precision not null default 0,

  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),     -- kept fresh by a trigger (section 4)

  -- id alone is already unique, so this pair is too. Naming it lets other
  -- tables point at (id, user_id) together: see the "task_owner" foreign keys
  -- below, which make a block or tick belong to the same account as its task.
  constraint tasks_id_user_id_key unique (id, user_id)
);


-- scheduled_blocks — a task committed to a time slot on the calendar.
-- One task can have many blocks (e.g. "Write report" on Mon 9:00 and Wed 14:00).
create table public.scheduled_blocks (
  id           uuid primary key default gen_random_uuid(),
  task_id      uuid not null,
  user_id      uuid not null default auth.uid()
                 references auth.users (id) on delete cascade,

  -- timestamptz stores an exact moment (kept in UTC). The browser shows it in
  -- the user's local time.
  start_at     timestamptz not null,
  end_at       timestamptz not null check (end_at > start_at),

  -- 'daily' / 'weekly': ONE row stands for the whole series. The app works
  -- out each occurrence from start_at in the browser (src/lib/calendar.ts).
  recurrence   public.recurrence_rule not null default 'none',

  -- The moment a series stops (null = it goes on forever). Set by the
  -- database when the task is marked done (section 4). Occurrences before it
  -- stay on the calendar; none appear after it.
  repeat_until timestamptz,

  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),    -- kept fresh by a trigger (section 4)

  -- Only a series can end: a one-off block never has a repeat_until.
  constraint repeat_until_only_on_series
    check (recurrence <> 'none' or repeat_until is null),

  -- A COMPOSITE foreign key: the pair (task_id, user_id) must exist together
  -- in tasks. So the task must exist AND belong to the same account as this
  -- block. Deleting the task deletes its blocks; deleting a block leaves the
  -- task alone.
  constraint scheduled_blocks_task_owner_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id)
    on delete cascade
);


-- task_completions — the tick log for routines: one row per routine per day
-- it was done. "Did I meditate on 2026-09-26?" = does a row exist?
create table public.task_completions (
  id              uuid primary key default gen_random_uuid(),
  task_id         uuid not null,
  user_id         uuid not null default auth.uid()
                    references auth.users (id) on delete cascade,
  occurrence_date date not null,                      -- the user's local day
  created_at      timestamptz not null default now(),

  -- The same routine can't be ticked twice on the same day. This is also what
  -- lets the app upsert: a second tick just hits this and does nothing.
  unique (task_id, occurrence_date),

  -- Same rule as for blocks: a tick belongs to its routine's owner.
  constraint task_completions_task_owner_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id)
    on delete cascade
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


-- -----------------------------------------------------------------------------
-- 3. Indexes — let Postgres find rows without reading the whole table
-- -----------------------------------------------------------------------------
-- (Primary keys and unique constraints create their own indexes already.
-- Foreign keys do NOT, so a foreign-key column that gets searched needs one.)

-- Calendar: "my blocks this week"
create index scheduled_blocks_user_start_idx on public.scheduled_blocks (user_id, start_at);

-- Task sheet: "this task's blocks". Also used by every task delete, to find
-- the blocks to cascade to.
create index scheduled_blocks_task_idx on public.scheduled_blocks (task_id);

-- Routines: "which routines did I tick between Monday and Sunday"
-- (task_completions.task_id needs no index of its own: the unique
-- (task_id, occurrence_date) index already starts with it.)
create index task_completions_user_date_idx on public.task_completions (user_id, occurrence_date);

-- Notes list, newest edit first
create index notes_user_updated_idx on public.notes (user_id, updated_at desc);

-- tasks has no extra index: the app loads all of a user's tasks at once and
-- sorts them into quadrants in the browser.


-- -----------------------------------------------------------------------------
-- 4. Triggers — Postgres runs these by itself when a row changes
-- -----------------------------------------------------------------------------
-- A trigger is a function Postgres runs by itself when something happens to a
-- row. The app never has to remember to do these jobs.

-- 4a. updated_at: stamp the time on every edit.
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

create trigger scheduled_blocks_set_updated_at
  before update on public.scheduled_blocks
  for each row execute function public.set_updated_at();

create trigger notes_set_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- 4b. Finishing a task ends its open series at that moment. Doing it here
-- means every client, and imports, follow the same rule. Reopening does not
-- clear repeat_until: the app offers to start a new series instead.
create function public.end_series_when_done()
returns trigger
language plpgsql
as $$
begin
  update public.scheduled_blocks
     set repeat_until = now()
   where task_id = new.id
     and recurrence <> 'none'
     and repeat_until is null;       -- a series that already ended keeps its end
  return null;                       -- ignored for an `after` trigger
end;
$$;

-- `after update of status` fires only when the statement sets status; the
-- `when` clause narrows it to "just became done".
create trigger tasks_end_series_when_done
  after update of status on public.tasks
  for each row
  when (new.status = 'done' and old.status is distinct from 'done')
  execute function public.end_series_when_done();


-- -----------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
-- The browser talks to the database directly, using a public key. RLS is what
-- stops user A reading or editing user B's rows. Once RLS is on, a table
-- returns nothing and accepts nothing until a policy allows it.
--
--   using (...)       → which existing rows you may see / update / delete
--   with check (...)  → what a new or changed row must look like to be saved
--
-- Every table has the same single rule, "own rows": `for all` covers select,
-- insert, update and delete at once. `(select auth.uid())` is worked out once
-- per query instead of once per row (Supabase's own advice).

alter table public.tasks            enable row level security;
alter table public.scheduled_blocks enable row level security;
alter table public.task_completions enable row level security;
alter table public.notes            enable row level security;

create policy "own rows" on public.tasks for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own rows" on public.scheduled_blocks for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own rows" on public.task_completions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own rows" on public.notes for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));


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


-- -----------------------------------------------------------------------------
-- 7. import_backup — restore a backup: add what's missing, never overwrite
-- -----------------------------------------------------------------------------
-- The app calls this with the whole JSON export (version 1 or 2):
--   supabase.rpc('import_backup', { payload })
-- Rows whose id already exists are skipped, including ids owned by another
-- account. Slots and check-offs whose task isn't in this account are skipped.
-- Every row goes to the caller's account (user_id isn't read from the file).
-- A function call is one transaction: any error and nothing is written.
-- Version 1 files: 'archived' becomes 'done', type and tags are ignored, and
-- series of done tasks end at the task's updated_at (as the old app did).
--
-- `security invoker` = it runs with the caller's rights, so RLS applies to
-- every row it reads or writes, exactly as if the app had sent them.
-- Returns what it did, e.g. {"tasks": {"added": 3, "skipped": 0}, …}.

create function public.import_backup(payload jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  file_version int := (payload ->> 'version')::int;
  -- Optional arrays: missing or null in the file means none.
  blocks_in jsonb := case when jsonb_typeof(payload -> 'scheduled_blocks') = 'array'
                          then payload -> 'scheduled_blocks' else '[]' end;
  completions_in jsonb := case when jsonb_typeof(payload -> 'task_completions') = 'array'
                               then payload -> 'task_completions' else '[]' end;
  notes_in jsonb := case when jsonb_typeof(payload -> 'notes') = 'array'
                         then payload -> 'notes' else '[]' end;
  total jsonb := '{}';
  added int;
begin
  if file_version is null or file_version not in (1, 2)
     or jsonb_typeof(payload -> 'tasks') is distinct from 'array' then
    raise exception 'Not an Eisenhower Note backup.'
      using errcode = '22023';
  end if;

  -- Tasks
  with incoming as (
    select * from jsonb_to_recordset(payload -> 'tasks') as r(
      id uuid, title text, notes_md text, quadrant smallint, status text,
      deadline date, est_minutes smallint, repeats recurrence_rule,
      position double precision, created_at timestamptz, updated_at timestamptz)
  ), inserted as (
    insert into tasks (id, title, notes_md, quadrant, status, deadline,
                       est_minutes, repeats, position, created_at, updated_at)
    select id, title, notes_md, coalesce(quadrant, 0),
           (case when status = 'archived' then 'done'
                 else coalesce(status, 'open') end)::task_status,
           deadline, est_minutes, coalesce(repeats, 'none'),
           coalesce(position, 0), coalesce(created_at, now()),
           coalesce(updated_at, now())
      from incoming
    on conflict do nothing
    returning 1
  )
  select count(*) into added from inserted;
  total := total || jsonb_build_object('tasks', jsonb_build_object(
    'added', added,
    'skipped', jsonb_array_length(payload -> 'tasks') - added));

  -- Scheduled blocks (only for tasks in this account)
  with incoming as (
    select * from jsonb_to_recordset(blocks_in) as r(
      id uuid, task_id uuid, start_at timestamptz, end_at timestamptz,
      recurrence recurrence_rule, repeat_until timestamptz, created_at timestamptz)
  ), inserted as (
    insert into scheduled_blocks (id, task_id, start_at, end_at, recurrence,
                                  repeat_until, created_at)
    select r.id, r.task_id, r.start_at, r.end_at, coalesce(r.recurrence, 'none'),
           case
             when coalesce(r.recurrence, 'none') = 'none' then null
             when r.repeat_until is not null then r.repeat_until
             when t.status = 'done' then t.updated_at
           end,
           coalesce(r.created_at, now())
      from incoming r
      join tasks t on t.id = r.task_id
    on conflict do nothing
    returning 1
  )
  select count(*) into added from inserted;
  total := total || jsonb_build_object('scheduled_blocks', jsonb_build_object(
    'added', added,
    'skipped', jsonb_array_length(blocks_in) - added));

  -- Routine check-offs (only for tasks in this account)
  with incoming as (
    select * from jsonb_to_recordset(completions_in) as r(
      id uuid, task_id uuid, occurrence_date date, created_at timestamptz)
  ), inserted as (
    insert into task_completions (id, task_id, occurrence_date, created_at)
    select r.id, r.task_id, r.occurrence_date, coalesce(r.created_at, now())
      from incoming r
      join tasks t on t.id = r.task_id
    on conflict do nothing
    returning 1
  )
  select count(*) into added from inserted;
  total := total || jsonb_build_object('task_completions', jsonb_build_object(
    'added', added,
    'skipped', jsonb_array_length(completions_in) - added));

  -- Notes
  with incoming as (
    select * from jsonb_to_recordset(notes_in) as r(
      id uuid, title text, content_md text, created_at timestamptz, updated_at timestamptz)
  ), inserted as (
    insert into notes (id, title, content_md, created_at, updated_at)
    select id, coalesce(title, ''), coalesce(content_md, ''),
           coalesce(created_at, now()), coalesce(updated_at, now())
      from incoming
    on conflict do nothing
    returning 1
  )
  select count(*) into added from inserted;
  total := total || jsonb_build_object('notes', jsonb_build_object(
    'added', added,
    'skipped', jsonb_array_length(notes_in) - added));

  return total;
end;
$$;

-- Signed-in users only. (Supabase also grants functions to `anon` by
-- default; take that away where the role exists.)
revoke all on function public.import_backup(jsonb) from public;
grant execute on function public.import_backup(jsonb) to authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function public.import_backup(jsonb) from anon;
  end if;
end;
$$;


-- =============================================================================
-- 8. purge_stale_guests — deleting guest demo accounts after 7 days
-- =============================================================================
-- "Try the demo" signs visitors in as anonymous users (auth.users.is_anonymous).
-- The daily cron calls this to delete those older than 7 days; everything they
-- own goes with them through the `on delete cascade` foreign keys.
-- SECURITY DEFINER: runs with the owner's rights (only the owner may delete
-- from auth.users), so it takes no arguments, never touches a real account,
-- and pins search_path to '' so a caller can't swap in their own auth.users.

create function public.purge_stale_guests()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  -- At most 1,000 a call keeps one run short; the daily cron catches up.
  with stale as (
    select id from auth.users
     where is_anonymous
       and created_at < now() - interval '7 days'
     order by created_at
     limit 1000
  )
  delete from auth.users u
   using stale
   where u.id = stale.id;
  get diagnostics removed = row_count;
  return removed;
end;
$$;

-- The cron has only the public anon key, so `anon` may call it too: all it
-- can do is the clean-up the cron does anyway.
revoke all on function public.purge_stale_guests() from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant execute on function public.purge_stale_guests() to anon;
  end if;
end;
$$;
grant execute on function public.purge_stale_guests() to authenticated;

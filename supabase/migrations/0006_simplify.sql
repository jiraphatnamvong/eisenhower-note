-- 0006: a simpler model, and import that never overwrites. Run after 0005.
--
-- Contract step: removes what no code uses any more (tasks.type, the
-- 'archived' status, tags). Apply straight after deploying the code that
-- stopped using them. See docs/OVERHAUL_PLAN.md, step 3.

-- ---------------------------------------------------------------------------
-- 1. Data clean-up, keeping each task's real last-changed time.
-- ---------------------------------------------------------------------------
alter table public.tasks disable trigger tasks_set_updated_at;

-- Anything archived since 0005 (by the old app) becomes done, like the rest.
update public.tasks set status = 'done' where status = 'archived';

alter table public.tasks enable trigger tasks_set_updated_at;

-- Only a series can end. ("Remove future blocks" in the old app could leave
-- an end date on a one-off block; it means nothing there.)
update public.scheduled_blocks set repeat_until = null where recurrence = 'none';
alter table public.scheduled_blocks
  add constraint repeat_until_only_on_series
    check (recurrence <> 'none' or repeat_until is null);

-- ---------------------------------------------------------------------------
-- 2. Drop tasks.type: a routine is a task whose repeats isn't 'none'.
--    Rows keep their repeats as they are: tasks made by the v1.2 app between
--    its deploy and this migration have type 'task' (the default) but may
--    repeat, and they are routines. (0005 already dropped the old
--    routines_must_repeat check that tied the two columns together.)
-- ---------------------------------------------------------------------------
alter table public.tasks drop column type;

-- ---------------------------------------------------------------------------
-- 3. Statuses are open | in_progress | done. Postgres can't drop an enum
--    value, so the type is rebuilt. The index and trigger that depend on the
--    column go first (the index isn't used; the trigger is recreated).
-- ---------------------------------------------------------------------------
drop index public.tasks_user_quadrant_status_idx;
drop trigger tasks_end_series_when_done on public.tasks;

alter table public.tasks alter column status drop default;
alter type public.task_status rename to task_status_v1;
create type public.task_status as enum ('open', 'in_progress', 'done');
alter table public.tasks
  alter column status type public.task_status using status::text::public.task_status,
  alter column status set default 'open';
drop type public.task_status_v1;

create trigger tasks_end_series_when_done
  after update of status on public.tasks
  for each row
  when (new.status = 'done' and old.status is distinct from 'done')
  execute function public.end_series_when_done();

-- ---------------------------------------------------------------------------
-- 4. Tags were never used by any screen.
-- ---------------------------------------------------------------------------
drop table public.task_tags;
drop table public.tags;

-- The app loads all of a user's tasks and filters in the browser, so no
-- query uses this one either.
drop index public.tasks_user_deadline_idx;

-- ---------------------------------------------------------------------------
-- 5. Restore a backup: add what's missing, never overwrite.
--
--    Takes a JSON export (version 1 or 2). Rows whose id already exists are
--    skipped, including ids owned by another account. Slots and check-offs
--    whose task isn't in this account are skipped. Every row goes to the
--    caller's account (user_id isn't read from the file). One transaction:
--    any error and nothing is written.
--    Version 1 files: 'archived' becomes 'done', type and tags are ignored,
--    and series of done tasks end at the task's updated_at (as the app did).
-- ---------------------------------------------------------------------------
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

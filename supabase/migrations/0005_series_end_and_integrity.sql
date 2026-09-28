-- 0005: series end dates, ownership checked across tables, one RLS policy
-- per table. Run after 0004_notes.sql.
--
-- Additive: the v1.1 app keeps working after this runs, so it can be applied
-- before the code that uses it ships. See docs/OVERHAUL_PLAN.md, step 1.

-- ---------------------------------------------------------------------------
-- 1. Guard: every block and check-off must belong to its task's owner.
--    The foreign keys added in section 5 require it; fail with a clear
--    message instead of a constraint error if old data breaks the rule.
-- ---------------------------------------------------------------------------
do $$
declare
  mismatched int;
begin
  select count(*) into mismatched from (
    select 1 from public.scheduled_blocks b
      join public.tasks t on t.id = b.task_id
     where b.user_id <> t.user_id
    union all
    select 1 from public.task_completions c
      join public.tasks t on t.id = c.task_id
     where c.user_id <> t.user_id
  ) as rows;
  if mismatched > 0 then
    raise exception
      '0005: % block/check-off row(s) belong to a different account than their task. Fix or delete them first (docs/database/DATABASE.md §14).',
      mismatched;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Series end dates.
--    repeat_until = the moment a daily/weekly series stops (null = forever).
--    Replaces guessing the end from tasks.updated_at, which moved whenever a
--    done task was edited.
-- ---------------------------------------------------------------------------
alter table public.scheduled_blocks
  add column repeat_until timestamptz,
  add column updated_at timestamptz not null default now();

create trigger scheduled_blocks_set_updated_at
  before update on public.scheduled_blocks
  for each row execute function public.set_updated_at();

-- Backfill: series of finished tasks end where the app used to end them
-- (the task's updated_at). Must run before section 3 touches those tasks.
update public.scheduled_blocks b
   set repeat_until = t.updated_at
  from public.tasks t
 where t.id = b.task_id
   and t.status in ('done', 'archived')
   and b.recurrence <> 'none'
   and b.repeat_until is null;

-- Finishing a task ends its open series at that moment. Doing it here means
-- every client, and imports, follow the same rule. Reopening does not clear
-- repeat_until: the app offers to start a new series instead.
-- ('archived' is included until 0006 removes it, for the v1.1 app.)
create function public.end_series_when_done()
returns trigger
language plpgsql
as $$
begin
  update public.scheduled_blocks
     set repeat_until = now()
   where task_id = new.id
     and recurrence <> 'none'
     and repeat_until is null;
  return null;
end;
$$;

create trigger tasks_end_series_when_done
  after update of status on public.tasks
  for each row
  when (new.status in ('done', 'archived')
        and old.status not in ('done', 'archived'))
  execute function public.end_series_when_done();

-- ---------------------------------------------------------------------------
-- 3. Archive goes away: archived tasks become done, so they're findable and
--    can be reopened. updated_at is left alone (the trigger is paused) so the
--    rows keep their real last-changed time. The 'archived' enum value itself
--    is removed in 0006, once no code writes it.
-- ---------------------------------------------------------------------------
alter table public.tasks disable trigger tasks_set_updated_at;
update public.tasks set status = 'done' where status = 'archived';
alter table public.tasks enable trigger tasks_set_updated_at;

-- The v1.2 app makes a routine by setting `repeats` alone (0006 drops
-- tasks.type). This v1.1 check ties the two columns together and would block
-- turning a routine back into a task until 0006 runs, so it goes now. The
-- v1.1 app always writes both columns consistently, so it doesn't need it.
alter table public.tasks drop constraint routines_must_repeat;

-- ---------------------------------------------------------------------------
-- 4. Index for "this task's blocks" (task sheet) and for cascading deletes.
-- ---------------------------------------------------------------------------
create index scheduled_blocks_task_idx on public.scheduled_blocks (task_id);

-- ---------------------------------------------------------------------------
-- 5. Ownership across tables: a block or check-off must belong to the same
--    account as its task. RLS alone only checks the row's own user_id, and
--    foreign-key checks ignore RLS.
-- ---------------------------------------------------------------------------
alter table public.tasks
  add constraint tasks_id_user_id_key unique (id, user_id);

alter table public.scheduled_blocks
  drop constraint scheduled_blocks_task_id_fkey,
  add constraint scheduled_blocks_task_owner_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id)
    on delete cascade;

alter table public.task_completions
  drop constraint task_completions_task_id_fkey,
  add constraint task_completions_task_owner_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id)
    on delete cascade;

-- ---------------------------------------------------------------------------
-- 6. One policy per table instead of four identical ones. (select auth.uid())
--    is evaluated once per query rather than once per row (Supabase advice).
--    tags / task_tags keep their policies; 0006 drops those tables.
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['tasks', 'scheduled_blocks', 'task_completions', 'notes'] loop
    execute format('drop policy %I on public.%I', t || ' select own', t);
    execute format('drop policy %I on public.%I', t || ' insert own', t);
    execute format('drop policy %I on public.%I', t || ' update own', t);
    execute format('drop policy %I on public.%I', t || ' delete own', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))',
      t);
  end loop;
end;
$$;

-- Manual per-user ordering of tasks/routines within a quadrant (drag to reorder).
-- Run after 0002_routines.sql.

alter table public.tasks
  add column position double precision not null default 0;

-- Preserve the current visible order (created_at asc), spaced so fractional
-- inserts between neighbours don't touch other rows.
with ranked as (
  select id, row_number() over (partition by user_id order by created_at, id) as r
  from public.tasks
)
update public.tasks t set position = r.r * 1024 from ranked r where t.id = r.id;

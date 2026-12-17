-- Guest demo (docs/SPEC.md §11): "Try the demo" signs a visitor in as an
-- anonymous Supabase user with a sample workspace. RLS already keeps every
-- account private, anonymous ones included. This migration only adds the
-- clean-up: guests are deleted 7 days after they start, and their tasks,
-- slots, check-offs and notes go with them (every table cascades from
-- auth.users).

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

-- Callable by the daily cron (/api/keep-alive), which has only the public
-- anon key. Anyone can call it, but all it can do is the clean-up the cron
-- does anyway: it only ever deletes guests past their 7 days, never a real
-- account, and it takes no arguments.
revoke all on function public.purge_stale_guests() from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant execute on function public.purge_stale_guests() to anon;
  end if;
end;
$$;
grant execute on function public.purge_stale_guests() to authenticated;

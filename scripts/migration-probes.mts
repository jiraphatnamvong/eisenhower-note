// For each migration: a query answering "is this migration's change already
// in the database?" as one row `{ applied: boolean }`.
//
// scripts/migrate.mjs uses them for databases where migrations were pasted
// into the SQL Editor (production got 0001–0004 that way), so nothing
// records which have run: a migration that isn't recorded but whose change
// is present gets recorded instead of run again. Each probe looks for
// something that migration alone adds (or removes).
// supabase/tests/migration-probes.test.ts checks them against every state.

export const MIGRATION_PROBES: Record<string, string> = {
  "0001": `select to_regclass('public.tasks') is not null as applied`,
  "0002": `select to_regclass('public.task_completions') is not null as applied`,
  "0003": `select exists (
             select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'tasks'
                and column_name = 'position') as applied`,
  "0004": `select to_regclass('public.notes') is not null as applied`,
  "0005": `select exists (
             select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'scheduled_blocks'
                and column_name = 'repeat_until') as applied`,
  "0006": `select to_regprocedure('public.import_backup(jsonb)') is not null as applied`,
  "0007": `select to_regprocedure('public.purge_stale_guests()') is not null as applied`,
};

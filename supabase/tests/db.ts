import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { PGlite } from "@electric-sql/pglite";
import { vi } from "vitest";

// Runs supabase/migrations/*.sql on PGlite (Postgres in-process, no Docker)
// behind a minimal stand-in for what Supabase provides: auth.users,
// auth.uid(), the `authenticated` role and the realtime publication.
// Same stand-in as docs/database/DATABASE.md §15.

const MIGRATIONS_DIR = path.resolve(__dirname, "../migrations");

const SUPABASE_STUB = `
  create schema auth;
  create table auth.users (
    id uuid primary key, email text,
    is_anonymous boolean not null default false,
    created_at timestamptz not null default now());
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create publication supabase_realtime;
  create role authenticated nologin;
  grant usage on schema auth, public to authenticated;
  grant execute on function auth.uid() to authenticated;
  alter default privileges in schema public grant all on tables to authenticated;
  alter default privileges in schema public grant execute on functions to authenticated;
`;

// Starting PGlite and running every migration takes a few seconds, more
// when the whole suite runs in parallel.
vi.setConfig({ testTimeout: 30_000 });

export const ALICE = "aaaaaaaa-0000-0000-0000-000000000001";
export const BOB = "bbbbbbbb-0000-0000-0000-000000000002";

/** Migration file names in the order they run (0001_…, 0002_…). */
export function migrationFiles(): string[] {
  return readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
}

/**
 * A fresh database with the stub, two users (Alice, Bob), and every migration
 * whose file name sorts at or before `upTo` (default: all of them).
 * `beforeMigration` runs right before the named migration, to seed data that
 * the migration must carry over.
 */
export async function createDb(
  opts: {
    upTo?: string;
    beforeMigration?: { file: string; run: (db: PGlite) => Promise<void> };
  } = {},
): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  await db.query(
    `insert into auth.users (id, email) values ($1, 'alice@example.com'), ($2, 'bob@example.com')`,
    [ALICE, BOB],
  );
  for (const file of migrationFiles()) {
    if (opts.upTo && file > opts.upTo) break;
    if (opts.beforeMigration?.file === file) await opts.beforeMigration.run(db);
    await db.exec(readFileSync(path.join(MIGRATIONS_DIR, file), "utf8"));
  }
  return db;
}

/**
 * Run `fn` as a signed-in app user: the `authenticated` role with
 * auth.uid() = userId, so RLS applies exactly as it does for the browser.
 * Everything is rolled back afterwards unless `commit` is true.
 */
export async function asUser<T>(
  db: PGlite,
  userId: string,
  fn: (tx: Pick<PGlite, "query" | "exec">) => Promise<T>,
  { commit = false } = {},
): Promise<T> {
  await db.exec("begin");
  try {
    await db.exec("set local role authenticated");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [
      userId,
    ]);
    const result = await fn(db);
    await db.exec(commit ? "commit" : "rollback");
    return result;
  } catch (error) {
    await db.exec("rollback");
    throw error;
  }
}

#!/usr/bin/env node
// Apply supabase/migrations/*.sql to the DEV database, in order, once each.
//
//   npm run db:migrate:dev            apply what's missing
//   npm run db:migrate:dev -- --list  show what has run and what's pending
//
// Reads DEV_DATABASE_URL from .env.local. Refuses to run unless that URL
// belongs to the same project as NEXT_PUBLIC_SUPABASE_URL and that project
// isn't production. Applied migrations are recorded in
// supabase_migrations.schema_migrations (the table the Supabase CLI uses),
// and each file runs in its own transaction.

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import pg from "pg";

// Production is never migrated by this script (see docs/OVERHAUL_PLAN.md).
const PRODUCTION_REFS = new Set(["aslteupqdgszguqwdslx"]);

const root = path.resolve(import.meta.dirname, "..");
const migrationsDir = path.join(root, "supabase", "migrations");

function readEnvLocal() {
  const env = {};
  for (const line of readFileSync(path.join(root, ".env.local"), "utf8").split(
    "\n",
  )) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match) env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
  }
  return env;
}

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

const env = readEnvLocal();
const databaseUrl = env.DEV_DATABASE_URL;
if (!databaseUrl) fail("DEV_DATABASE_URL is not set in .env.local.");

const appRef = env.NEXT_PUBLIC_SUPABASE_URL?.match(
  /^https:\/\/([a-z0-9]+)\.supabase\.co/,
)?.[1];
if (!appRef) fail("NEXT_PUBLIC_SUPABASE_URL is not a supabase.co project URL.");
if (PRODUCTION_REFS.has(appRef)) {
  fail(`.env.local points at production (${appRef}). Refusing to migrate.`);
}
const { username, hostname } = new URL(databaseUrl);
if (!`${username}@${hostname}`.includes(appRef)) {
  fail(
    `DEV_DATABASE_URL isn't for the app's project (${appRef}). Refusing to migrate.`,
  );
}

const files = readdirSync(migrationsDir)
  .filter((f) => /^\d+_.*\.sql$/.test(f))
  .sort();

const client = new pg.Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

try {
  await client.query(`
    create schema if not exists supabase_migrations;
    create table if not exists supabase_migrations.schema_migrations (
      version text primary key,
      statements text[],
      name text
    );
  `);
  const { rows } = await client.query(
    "select version from supabase_migrations.schema_migrations",
  );
  const applied = new Set(rows.map((r) => r.version));

  console.log(`Project ${appRef}`);
  for (const file of files) {
    const [version, ...rest] = file.replace(/\.sql$/, "").split("_");
    const name = rest.join("_");
    if (applied.has(version)) {
      console.log(`  ✓ ${file} (already applied)`);
      continue;
    }
    if (process.argv.includes("--list")) {
      console.log(`  · ${file} (pending)`);
      continue;
    }
    const sql = readFileSync(path.join(migrationsDir, file), "utf8");
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query(
        "insert into supabase_migrations.schema_migrations (version, statements, name) values ($1, $2, $3)",
        [version, [sql], name],
      );
      await client.query("commit");
      console.log(`  + ${file} (applied)`);
    } catch (error) {
      await client.query("rollback");
      fail(`${file} failed and was rolled back: ${error.message}`);
    }
  }
  // Tell PostgREST to pick up new tables and columns straight away.
  await client.query("notify pgrst, 'reload schema'");
} finally {
  await client.end();
}

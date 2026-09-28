#!/usr/bin/env node
// Apply supabase/migrations/*.sql in order, once each.
//
//   npm run db:migrate:dev                      dev project (DEV_DATABASE_URL)
//   npm run db:migrate:prod -- --up-to 0005     production (PROD_DATABASE_URL)
//
// Options: --list (show what has run and what would run, change nothing),
//          --up-to <version> (stop after that migration).
//
// Connection strings come from .env.local and must be the Supabase *Session
// pooler* URL (the direct host is IPv6-only). Each migration runs in its own
// transaction and is recorded in supabase_migrations.schema_migrations, the
// table the Supabase CLI uses.
//
// Safety:
// - dev refuses a production project, or a URL for a different project than
//   NEXT_PUBLIC_SUPABASE_URL;
// - prod only accepts a production project and makes you type its reference
//   before changing anything (so it can't run unattended);
// - a migration that isn't recorded but whose change is already in the
//   database (pasted into the SQL Editor by hand) is recorded, not re-run:
//   see scripts/migration-probes.mts.

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";

import pg from "pg";

import { MIGRATION_PROBES } from "./migration-probes.mts";

const PRODUCTION_REFS = new Set(["aslteupqdgszguqwdslx"]);

const root = path.resolve(import.meta.dirname, "..");
const migrationsDir = path.join(root, "supabase", "migrations");

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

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

/** The project reference in a Supabase connection string's user or host. */
function projectRef(databaseUrl) {
  const { username, hostname } = new URL(databaseUrl);
  return (
    username.match(/^postgres\.([a-z0-9]+)$/)?.[1] ??
    hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/)?.[1] ??
    null
  );
}

const args = process.argv.slice(2);
const target = args.includes("--prod") ? "prod" : "dev";
const listOnly = args.includes("--list");
const upTo = args.includes("--up-to")
  ? args[args.indexOf("--up-to") + 1]
  : null;
if (args.includes("--up-to") && !/^\d{4}$/.test(upTo ?? "")) {
  fail("--up-to needs a 4-digit migration version, e.g. --up-to 0005");
}

const env = readEnvLocal();
const variable = target === "prod" ? "PROD_DATABASE_URL" : "DEV_DATABASE_URL";
const databaseUrl = env[variable];
if (!databaseUrl) fail(`${variable} is not set in .env.local.`);
const ref = projectRef(databaseUrl);
if (!ref) fail(`${variable} isn't a Supabase connection string.`);

if (target === "dev") {
  const appRef = env.NEXT_PUBLIC_SUPABASE_URL?.match(
    /^https:\/\/([a-z0-9]+)\.supabase\.co/,
  )?.[1];
  if (PRODUCTION_REFS.has(ref) || PRODUCTION_REFS.has(appRef)) {
    fail("That's the production project. Use npm run db:migrate:prod.");
  }
  if (ref !== appRef) {
    fail(
      `DEV_DATABASE_URL is for ${ref}, but the app points at ${appRef}. Refusing.`,
    );
  }
} else if (!PRODUCTION_REFS.has(ref)) {
  fail(`PROD_DATABASE_URL is for ${ref}, which isn't the production project.`);
}

const files = readdirSync(migrationsDir)
  .filter((f) => /^\d{4}_.*\.sql$/.test(f))
  .sort()
  .filter((f) => !upTo || f.slice(0, 4) <= upTo);

const client = new pg.Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

try {
  const { rows: tracked } = await client.query(
    "select to_regclass('supabase_migrations.schema_migrations') is not null as exists",
  );
  const applied = new Set();
  if (tracked[0].exists) {
    const { rows } = await client.query(
      "select version from supabase_migrations.schema_migrations",
    );
    for (const row of rows) applied.add(row.version);
  }

  // Work out the plan before changing anything.
  const plan = [];
  for (const file of files) {
    const version = file.slice(0, 4);
    if (applied.has(version)) {
      plan.push({ file, version, action: "done" });
      continue;
    }
    const probe = MIGRATION_PROBES[version];
    if (!probe) fail(`No probe for ${file} in scripts/migration-probes.mts.`);
    const { rows } = await client.query(probe);
    plan.push({ file, version, action: rows[0].applied ? "record" : "run" });
  }

  console.log(`${target === "prod" ? "PRODUCTION" : "Dev"} project ${ref}`);
  const label = {
    done: "already applied",
    record: "applied by hand earlier: will be recorded, not run",
    run: "will run",
  };
  for (const step of plan) console.log(`  ${step.file}: ${label[step.action]}`);

  const todo = plan.filter((step) => step.action !== "done");
  if (listOnly || todo.length === 0) {
    if (todo.length === 0) console.log("Nothing to do.");
    process.exit(0);
  }

  if (target === "prod") {
    if (!process.stdin.isTTY) {
      fail(
        "Production needs a person at the keyboard to confirm. Run it in a terminal.",
      );
    }
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    const answer = await rl.question(
      `\nThis changes the PRODUCTION database. Have a backup? Type the project reference (${ref}) to go ahead: `,
    );
    rl.close();
    if (answer.trim() !== ref) fail("Not confirmed. Nothing was changed.");
  }

  await client.query(`
    create schema if not exists supabase_migrations;
    create table if not exists supabase_migrations.schema_migrations (
      version text primary key,
      statements text[],
      name text
    );
  `);
  for (const { file, version, action } of todo) {
    const name = file.slice(5).replace(/\.sql$/, "");
    const sql = readFileSync(path.join(migrationsDir, file), "utf8");
    await client.query("begin");
    try {
      if (action === "run") await client.query(sql);
      await client.query(
        "insert into supabase_migrations.schema_migrations (version, statements, name) values ($1, $2, $3)",
        [version, [sql], name],
      );
      await client.query("commit");
      console.log(`  + ${file} (${action === "run" ? "applied" : "recorded"})`);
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

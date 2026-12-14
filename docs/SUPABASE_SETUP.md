# Supabase Setup (from zero)

One-time setup for a new Supabase backend: about 10 minutes. The app needs
only Supabase; there is no other server.

Day-to-day development and the e2e suite use a **local** Supabase in Docker
(next section). Sections 1–5 are for the hosted production project.

## 0. Local Supabase (development and e2e)

Needs Docker Desktop running. The Supabase CLI is a dev dependency.

1. `npm run db:start` starts Postgres, Auth, Realtime and Studio in Docker
   and applies every file in `supabase/migrations/`. The first start pulls
   the images (about 1–2 GB). Settings: `supabase/config.jsonc` (email
   confirmation off, Site URL `http://localhost:3000`).
2. `npx supabase status` prints the API URL and publishable key; put them
   in `.env.local` as `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (see `.env.example`).
3. `npm run dev`, then sign up at http://localhost:3000. Emails (password
   reset) land in Mailpit at http://127.0.0.1:54324; Studio is at
   http://127.0.0.1:54323.

- `npm run db:reset` rebuilds the database from the migrations (all local
  data is lost). Run it after adding or editing a migration.
- `npm run db:stop` stops the containers (data is kept); the stack uses about
  2 GB of RAM while it runs.
- The e2e suite (`playwright.config.ts`) refuses to start unless
  `NEXT_PUBLIC_SUPABASE_URL` is local.

## 1. Create the project

1. https://supabase.com → **Start your project** → sign up.
2. **New project**: name `eisenhower-note`, generate a database password and
   keep it in a password manager (the app doesn't use it), pick the nearest
   region, Free plan.
3. Wait about 2 minutes for it to provision.

## 2. Connect the app

**Project Settings → API Keys**, then copy into `.env.local` (start from
`.env.example`, which lays out the dev and production values and says which
command uses each; `.env.local` is git-ignored):

| Dashboard value                             | Env var                         |
| ------------------------------------------- | ------------------------------- |
| Project URL                                 | `NEXT_PUBLIC_SUPABASE_URL`      |
| Publishable key (older UI: `anon` `public`) | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |

> ⚠️ Never put the `service_role` / secret key in the app or the repo: it
> bypasses Row Level Security.

Without these the app still starts and shows a "Supabase not configured"
strip.

## 3. Create the database

Run the migrations **in order**, in one of three ways (locally,
`npm run db:start` / `npm run db:reset` already does this):

- **`npm run db:migrate:prod`** (production), or **`npm run db:migrate:dev`**
  for a hosted dev project if you keep one. Add the project's connection
  string to `.env.local` as
  `DEV_DATABASE_URL` or `PROD_DATABASE_URL`, using **Connect → Session
  pooler** (IPv4; the "direct" address is IPv6-only, which many networks
  can't reach). The script (`scripts/migrate.mjs`) applies only what's missing,
  records it in `supabase_migrations.schema_migrations`, and runs each file
  in a transaction. Migrations that were pasted in by hand are recognised
  and recorded instead of re-run. `-- --list` shows the plan without
  changing anything; `-- --up-to 0005` stops after that migration.
  Dev mode refuses production; production mode refuses anything else and
  asks you to type the project reference first.
- Pasted into **SQL Editor**, one file at a time.
- The Supabase CLI (`supabase db push`), if installed.

1. `supabase/migrations/0001_init.sql`: tasks, blocks, tags, RLS, realtime
2. `supabase/migrations/0002_routines.sql`: routines + check-offs
3. `supabase/migrations/0003_task_position.sql`: manual order
4. `supabase/migrations/0004_notes.sql`: notes
5. `supabase/migrations/0005_series_end_and_integrity.sql`: series end dates,
   ownership checks, one access policy per table
6. `supabase/migrations/0006_simplify.sql`: routine = a task that repeats,
   statuses open / in progress / done, tags removed, `import_backup`
7. `supabase/migrations/0007_guest_cleanup.sql`: `purge_stale_guests`,
   which deletes guest demo accounts after 7 days

They also switch on Row Level Security and add `tasks`,
`scheduled_blocks`, `task_completions` and `notes` to Realtime; there is
nothing to toggle by hand. What each table holds:
[`database/DATABASE.md`](database/DATABASE.md).

## 4. Auth settings

**Authentication → Sign In / Providers → Allow anonymous sign-ins**: on.
"Try the demo" signs visitors in as anonymous users; with it off, the button
says "The demo is switched off right now." The local stack has it on
(`supabase/config.jsonc`). Supabase limits it to 30 an hour per IP address
(**Authentication → Rate Limits**).

**Authentication → Sign In / Providers → Email**:

- **Confirm email**: on means sign-up sends a confirmation email and the user
  must click it before signing in; off means sign-up signs you straight in.
  The local stack has it off, which the e2e suite needs: it signs up its own
  test accounts and expects to be signed in at once.

**Authentication → URL Configuration**:

- **Site URL**: `http://localhost:3000` for development, your production
  domain once deployed.
- **Redirect URLs**: add `http://localhost:3000/auth/confirm` and
  `https://<your-domain>/auth/confirm`. The "Forgot password?" email links
  there; without it, recovery links are rejected. The default **Reset
  password** email template works as-is.

## 5. Deploying (Vercel)

Releases, including production migrations, follow
[`RELEASING.md`](RELEASING.md).

Set the same two env vars in the Vercel project, and add the production
domain to the Site URL and Redirect URLs above.

Also set **`CRON_SECRET`** (Production) to a random string of at least 16
letters and digits. The daily cron in `vercel.json` sends it to
`/api/keep-alive`, which runs one query so the Free-plan project is never
paused for inactivity; without it the route refuses every request. Vercel
reads the value at build time, so redeploy after setting or changing it.

## 6. Test accounts

The e2e suite signs in as `e2e-worker-<n>@example.com` (one per parallel
worker) and wipes that account's data on each run, so it only runs against
the local stack. If an account doesn't exist, the suite signs it up;
`npm run db:reset` removes them. Auth rate-limits sign-ups (30 per 5 minutes
per IP, also locally), so the suite reuses the accounts rather than creating
fresh ones.

## 7. Google sign-in (not built)

The app has no Google button yet (see `SPEC.md`), so enabling the provider
alone does nothing. When it's built, it will need:

1. Google Cloud Console → an OAuth 2.0 Client ID (Web) with the redirect URI
   `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Supabase → **Authentication → Providers → Google** → paste the Client ID
   and secret.
3. A "Continue with Google" button calling `signInWithOAuth` on `/login`.

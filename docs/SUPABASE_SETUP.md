# Supabase Setup (from zero)

One-time setup for a new Supabase backend: about 10 minutes. The app needs
only Supabase; there is no other server.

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

Run the migrations **in order**, in one of three ways:

- **`npm run db:migrate:dev`** (dev) or **`npm run db:migrate:prod`**
  (production). Add the project's connection string to `.env.local` as
  `DEV_DATABASE_URL` or `PROD_DATABASE_URL`, using **Connect → Session
  pooler** (IPv4; the "direct" address is IPv6-only and doesn't work from
  WSL). The script (`scripts/migrate.mjs`) applies only what's missing,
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

They also switch on Row Level Security and add `tasks`,
`scheduled_blocks`, `task_completions` and `notes` to Realtime; there is
nothing to toggle by hand. What each table holds:
[`database/DATABASE.md`](database/DATABASE.md).

## 4. Auth settings

**Authentication → Sign In / Providers → Email**:

- **Confirm email**: on means sign-up sends a confirmation email and the user
  must click it before signing in; off means sign-up signs you straight in.
  **Keep it off on any project the e2e suite runs against**: the suite signs
  up its own test accounts and expects to be signed in at once.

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

## 6. Test accounts

The e2e suite signs in as `e2e-worker-<n>@example.com` (one per parallel
worker) and wipes that account's data on each run. If an account doesn't
exist, the suite signs it up. Delete them any time under **Authentication →
Users**. Supabase rate-limits sign-ups (about 30 per 5 minutes per IP), so
the suite reuses the accounts rather than creating fresh ones.

## 7. Google sign-in (not built)

The app has no Google button yet (see `SPEC.md`), so enabling the provider
alone does nothing. When it's built, it will need:

1. Google Cloud Console → an OAuth 2.0 Client ID (Web) with the redirect URI
   `https://<project-ref>.supabase.co/auth/v1/callback`.
2. Supabase → **Authentication → Providers → Google** → paste the Client ID
   and secret.
3. A "Continue with Google" button calling `signInWithOAuth` on `/login`.

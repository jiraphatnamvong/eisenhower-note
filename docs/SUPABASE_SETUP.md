# Supabase Setup (from zero)

One-time setup for the Eisenhower Note backend. ~5 minutes.

## 1. Create account

Go to https://supabase.com → **Start your project** → sign up (GitHub login recommended).

## 2. Create project

Dashboard → **New project**:

- **Name:** `eisenhower-note`
- **Database password:** generate and **save it** (password manager). Not needed for app development.
- **Region:** closest to you
- **Plan:** Free

Wait ~2 minutes for provisioning.

## 3. Get API credentials

**Project Settings → API Keys**:

- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`
- `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`

> ⚠️ Never copy the `service_role` key into the app or the repo — it bypasses Row Level Security.

`.env.local` is git-ignored; never commit it.

## 4. Database schema & security

Handled by SQL migrations in `supabase/migrations/` (tables, indexes, RLS policies per `docs/ARCHITECTURE.md` §5). Apply via the dashboard SQL editor or Supabase CLI — see the migration files.

## 5. Realtime

Enabled for `tasks` and `scheduled_blocks` (cross-device sync, FR-A2) — done via migration/dashboard toggle.

## 6. Password reset

The "Forgot password?" flow emails a recovery link that lands on `/auth/confirm`.
For it to work, allow that URL in the dashboard:

1. **Authentication → URL Configuration → Redirect URLs** → add:
   - `http://localhost:3000/auth/confirm` (local dev)
   - `https://<your-domain>/auth/confirm` (production, when deployed)
2. The default **Reset password** email template works as-is.

## 7. Google sign-in (deferred)

Email/password works out of the box. To enable Google later:

1. Google Cloud Console → create OAuth 2.0 Client ID (Web), authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
2. Supabase dashboard → **Authentication → Providers → Google** → paste Client ID + Secret → Save.

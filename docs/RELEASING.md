# Releasing

How a new version goes out. The owner runs the steps marked **(you)**; an
assistant can prepare everything else but never runs a production
migration, merges, or pushes without the owner's go.

The live site is https://eisenhower-note.vercel.app (Vercel deploys `main`).
The production Supabase project is `aslteupqdgszguqwdslx`; development and
tests use `tkjrroiikhdrueftkrqu` (see `SUPABASE_SETUP.md`).

## Before you start

- The branch has passed `npm run test`, `npx tsc --noEmit -p .`,
  `npm run lint`, and the full e2e suite on a production build against the
  dev project (`CI=1 npx playwright test`).
- New migrations have been applied to the dev project with
  `npm run db:migrate:dev` and have PGlite tests in `supabase/tests/`.
- `docs/SPEC.md` describes the new behaviour, and `docs/HISTORY.md` has the
  release entry.

## A release without database changes

1. **(you)** Merge the pull request into `main`. Vercel deploys it in a
   minute or two.
2. Check the live site loads, then smoke test what changed.
3. **(you)** Tag it: `git tag -a vX.Y -m "…"` on the merge commit, then
   `git push origin vX.Y`.

## A release with database changes

Migrations come in two kinds, and the order matters:

- **Additive** (adds columns, tables, triggers): safe while the old app is
  still running. Apply **before** the deploy.
- **Contract** (drops or renames things the old app uses): apply **right
  after** the deploy.

1. **Back up (you).** Live site → Dashboard → Export & backup → **JSON**.
2. **Connect (you).** Add `PROD_DATABASE_URL=` to `.env.local` (production
   project → Connect → **Session pooler**, with the database password; the
   direct host is IPv6-only and doesn't work from WSL). The layout is in
   `.env.example`.
3. **Preview.** `npm run db:migrate:prod -- --list` shows what has run and
   what will run, and changes nothing. A read-only check of the data the
   migration touches is worth doing too.
4. **Additive migration (you, in a terminal).**
   `npm run db:migrate:prod -- --up-to <version>`, then type the project
   reference when asked. (It refuses to run without a real terminal, so the
   `!` prefix in Claude Code won't work.)
5. **Deploy (you).** Merge the pull request into `main`; check the live site
   serves the new version.
6. **Contract migration (you, in a terminal).** `npm run db:migrate:prod`.
7. **Reload** every open tab and the installed app on each device: a page
   still running the old version may ask the database for things that no
   longer exist.
8. **Smoke test** on the live site, then **tag** (as above).
9. **Tidy up (you).** Remove `PROD_DATABASE_URL` from `.env.local` until the
   next release.

## If something goes wrong

- After an additive migration or the deploy, the old app still works with
  the new database: reverting the deploy is enough.
- After a contract migration, the old app no longer matches the database:
  fix forward, or restore from the backup (Import JSON adds what's missing;
  it never overwrites).

## Past releases

v1.2 (2026-09-28) followed the second checklist: 0005 → deploy → 0006. See
`HISTORY.md`.

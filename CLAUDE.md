@AGENTS.md

# Eisenhower Note

Eisenhower matrix + calendar in one app: sort tasks by urgency × importance,
then commit them to a time slot. Single user, web (desktop + phone).
Product context: `PRODUCT.md`. What the app can and can't do today:
`docs/SPEC.md`.
Behaviour is pinned by the Playwright suite in `e2e/` — UI changes must not
change behaviour or the accessible names those tests use. If you change what
a user can do, update `docs/SPEC.md` in the same commit. Don't use the
retired `FR-*` / `D12` / `ADR-*` tags; they survive only in the applied
migrations 0001–0004 (see `docs/HISTORY.md`).

## Commands

- `npm run dev` — dev server (http://localhost:3000)
- `npm run test` — Vitest: unit tests (`src/**/*.test.ts(x)`) and database
  tests (`supabase/tests/`, every migration run on in-process PGlite)
- `npm run lint` · `npx tsc --noEmit -p .` — lint and typecheck
- `npm run db:start` / `db:stop` / `db:reset` — local Supabase in Docker
  (Docker Desktop must be running); `db:reset` rebuilds it from
  `supabase/migrations/`. Setup: `docs/SUPABASE_SETUP.md` §0
- `npm run db:migrate:prod` is for the owner to run in a terminal (typed
  confirmation); never run it for them. Release steps:
  `docs/RELEASING.md`
- `CI=1 npx playwright test` — full e2e on a **production build** (needs its
  port free; stop the dev server first). Without `CI=1` it reuses a running
  dev server, which is fine for a single spec file. The port is `E2E_PORT`
  (default 3000, set in `e2e/server.ts` only): if another project holds 3000,
  run with `$env:E2E_PORT=3100`. Before any test, `e2e/global-setup.ts`
  refuses a server on that port that isn't this app.

## Where things live

Map and "where do I change…" table: `docs/PROJECT_STRUCTURE.md`. In short:
routes in `src/app/` stay thin and render a `<Page>Screen` from
`src/components/<page>/`; shared UI is in `components/{board,task,app-shell}`;
non-UI code is in `src/lib/` (only `lib/data/` reads and writes app data; `lib/` never
imports from `components/`). `components/ui/` is shadcn-generated.

## Design system

The UI follows the **Departure Board** design system in the root `DESIGN.md`
(tokens in `src/app/globals.css`, per-quadrant classes in `src/lib/quadrants.ts`).
Rules that are easy to break: signal yellow only for committed time (plus the
Triage button and the schedule picker's Save); red only for due/overdue and
destructive confirms; color is never the only signal (plates carry numerals);
flat seams, not shadows. Reuse the shared pieces rather than restyling by hand:
`<Button variant="signal" | "band-outline" | "band-ghost">`, the `caps` utility
for condensed uppercase labels, `max-sm:min-h-11` for 44px phone targets. UI work goes through the Impeccable skill
(`/impeccable …`); after changing a page, keep `DESIGN.md` in sync
(`/impeccable document`).

## Testing gotchas

- e2e tests sign in as `e2e-worker-<n>@example.com` and wipe that account's
  data. `.env.local` points at the **local** Supabase
  (`http://127.0.0.1:54321`), and `playwright.config.ts` refuses any other
  URL; never loosen that guard. Restart a running dev server after changing
  `.env.local`: it is reused without `CI=1` and keeps its old values.
- Build test dates with `localDate(days)` from `e2e/fixtures.ts`, never
  `toISOString()`: the browser and the app use local dates, UTC can be a
  different day. Reproduce date bugs with `TZ=Pacific/Honolulu`.
- Each parallel slot owns one account and one `e2e/.auth/worker-<n>.json`,
  keyed by `parallelIndex` (never `workerIndex` / `TEST_WORKER_INDEX`, which
  grows on worker restarts). The fixtures refuse to reuse, save, or wipe a
  session that belongs to another slot's account.
- After upgrading `@playwright/test`, run `npx playwright install chromium`:
  otherwise every test fails at `browserType.launch` ("Executable doesn't
  exist"). Don't pipe `playwright test` into `tail`, which hides its exit
  code; read the summary counts.
- `wipe failed: 401 … "JWT issued at future"` right after Docker Desktop
  starts is clock skew between Windows and Docker's VM, not a bug; it passes
  on retry or once the clocks settle.
- Parallel mobile runs against `next dev` are slower and flakier than a
  production build; confirm a suspicious failure with `--retries=0 --workers=1`.

## Conventions

- Conventional Commits (`feat(scope): …`, `fix: …`, `refactor: …`, `chore: …`).
- Work on a branch, and push it whenever that makes sense (for example once
  the checks pass); asking the owner first is fine too. Pushing to `main`
  deploys the live site through Vercel, so ask before that, and before
  opening or merging a pull request or deleting a branch on GitHub.
  Production migrations are theirs to run (`docs/RELEASING.md`).
- Husky + lint-staged run Prettier and ESLint on commit.

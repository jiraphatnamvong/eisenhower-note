# Eisenhower Note

An Eisenhower Decision Matrix + Calendar web app: decide **what** matters in
the matrix, then commit **when** by giving the task a time slot on the
calendar.

**Live:** https://eisenhower-note.vercel.app · **Version:** v1.7 (2026-12-17)

**Try it without an account:** open
https://eisenhower-note.vercel.app/demo, or press **Try the demo** on the
homepage. You get a private sample workspace (tasks, slots, routines and a
note), deleted after 7 days.

![The matrix: an inbox, routines and the four quadrants, each task with its time slot](docs/screenshots/matrix.png)

| Calendar                                                                                     | Dashboard                                                                                               |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| ![Week view: each day's slots on top, today's timeline below](docs/screenshots/calendar.png) | ![Due and overdue tasks for the week, and today's slots and routines](docs/screenshots/dashboard.png)   |
| **Dark mode**                                                                                | **Phone**                                                                                               |
| ![The matrix in dark mode](docs/screenshots/matrix-dark.png)                                 | <img src="docs/screenshots/mobile.png" alt="The matrix on a phone, with bottom navigation" width="240"> |

<sub>Demo account and made-up tasks on a local Supabase; regenerate with `npm run screenshots`.</sub>

## Features

- **Eisenhower Matrix:** inbox plus 4 quadrants (Do / Schedule / Delegate /
  Delete). Drag to sort and reorder with mouse, long-press touch or keyboard;
  the board you drag over makes room where the task will land. Full-screen
  triage mode (keys 1–4).
- **Scheduling:** give a task a date, start and end (optionally repeating
  daily or weekly) from its time cell; the same picker on desktop and phone.
- **Routines:** repeating tasks ticked off per day (e.g. "take medicine,
  daily"). **End routine** stops one and keeps its history; **Reopen** brings
  it back and can resume its time slots. Delete is the only eraser.
- **Calendar:** day / week / month on a 24-hour grid, deadline markers,
  overlapping slots side by side.
- **Dashboard:** due and overdue for the week ahead, today's slots and
  routines, export and backup.
- **Notes:** markdown notes with checklists on every task, plus a Notes page;
  everything searchable from the command palette (Ctrl K / ⌘K).
- **Homepage and guest demo:** signed-out visitors get a homepage that
  explains the app; one click there or on the sign-in page opens a private sample
  workspace as a guest, no sign-up; a daily clean-up deletes it after 7 days.
- **Platform:** email + password sign-in with password reset, live sync
  between devices, dark mode, installable app, JSON / Markdown / calendar
  (.ics) export, and a JSON restore that only adds what's missing.

Exactly what it can and can't do: [`docs/SPEC.md`](docs/SPEC.md).

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui
· dnd-kit · Supabase (Auth + Postgres + RLS + Realtime) · TanStack Query ·
Zustand · Vitest (+ PGlite for database tests) · Playwright

## Getting started

```bash
npm install
npm run db:start             # local Supabase in Docker (Docker Desktop running)
cp .env.example .env.local   # paste the key from `npx supabase status`
npm run dev                  # http://localhost:3000
```

Requires Node 22.18 or newer: the test runner and the migration scripts rely on it.
Before the first browser test run, and after every Playwright upgrade, run
`npx playwright install chromium` (each Playwright version needs its own
browser build).

Supabase setup, local and production:
[`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md).

## Scripts

| Command                        | Purpose                                                                                                                                 |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                  | Dev server with hot reload                                                                                                              |
| `npm run build` / `start`      | Production build / serve                                                                                                                |
| `npm run test`                 | Unit tests and database tests (migrations run on in-process PGlite)                                                                     |
| `npm run test:e2e`             | Browser tests (Playwright, desktop + phone) on a production build; `CI=1` never reuses a running server; port `E2E_PORT` (default 3000) |
| `npm run lint` / `format`      | ESLint / Prettier                                                                                                                       |
| `npm run screenshots`          | Retake `docs/screenshots/` with a demo account on the local Supabase (app running on port 3000)                                         |
| `npm run db:start` / `db:stop` | Start / stop the local Supabase in Docker (migrations applied on start)                                                                 |
| `npm run db:status`            | Local Supabase URLs and keys (paste the publishable key into `.env.local`)                                                              |
| `npm run db:reset`             | Rebuild the local database from `supabase/migrations/` (local data is lost)                                                             |
| `npm run db:migrate:prod`      | Apply migrations to production: the owner, in a terminal (`docs/RELEASING.md`)                                                          |

## Project structure

Routes live in `src/app/` and stay thin; each page's UI is a `<Page>Screen` in
`src/components/<page>/`; shared building blocks are in
`src/components/{board,task,app-shell}/`; everything that isn't UI is in
`src/lib/`. Database migrations and their tests are in `supabase/`, helper
scripts in `scripts/`. Full map and a "where do I change…" table:
[`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md).

## Documentation

| Question                                | Read                                                                                                |
| --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| What can the app do, and what can't it? | [`docs/SPEC.md`](docs/SPEC.md)                                                                      |
| How is it built?                        | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)                                                      |
| Where is the code for X?                | [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md)                                            |
| What's in the database?                 | [`docs/database/DATABASE.md`](docs/database/DATABASE.md) + [`schema.sql`](docs/database/schema.sql) |
| How do I set up Supabase?               | [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md)                                                  |
| How does a release go out?              | [`docs/RELEASING.md`](docs/RELEASING.md)                                                            |
| How did it get here?                    | [`docs/HISTORY.md`](docs/HISTORY.md)                                                                |
| How should it look?                     | [`DESIGN.md`](DESIGN.md) (sidecar `.impeccable/design.json`)                                        |
| Who is it for?                          | [`PRODUCT.md`](PRODUCT.md)                                                                          |

`prototype/` holds the pre-implementation mockups from v1.0; the current look
is `DESIGN.md`.

## License

[MIT](LICENSE) © 2026 Jiraphat Namvong

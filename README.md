# Eisenhower Note

An Eisenhower Decision Matrix + Calendar web app — decide **what** matters in the matrix, commit **when** by giving the task a time slot on the calendar.

**Live:** https://eisenhower-note.vercel.app · **Version:** v1.1 (2026-09-26: four pages — Matrix, Notes, Calendar, Dashboard — and the Departure Board redesign)

## Features

- **Eisenhower Matrix** — inbox + 4 quadrants (Do / Schedule / Delegate / Delete), drag-and-drop triage and manual reorder (mouse, long-press touch, keyboard), full-screen triage mode (keys 1–4)
- **Scheduling** — give a task a date, start and end time (optionally daily/weekly) from its time cell; the same picker on desktop and phone
- **Notes** — markdown notes on every task (with clickable checklists), plus a Notes page for free-form notes with autosave; everything searchable from the command palette (Ctrl K / ⌘K)
- **Calendar** — day/week/month views on a 24h grid, deadline markers, overlapping blocks in side-by-side lanes
- **Routines** — recurring tasks with per-day check-off (e.g. "take medicine 7am daily"); archive ends a routine but keeps your history; delete is the only eraser
- **Dashboard** — status radar: due & overdue for the week ahead, today's schedule and routine check-offs, export & backup
- **Platform** — email + password sign-in with password reset, cross-device sync, dark mode, installable PWA, JSON/Markdown/ICS export and JSON re-import

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui · dnd-kit · Supabase (Auth + Postgres + RLS + Realtime) · TanStack Query · Zustand · Vitest · Playwright

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in the dev project's key (see the comments)
npm run dev                  # http://localhost:3000
```

Requires Node ≥ 20 (repo uses Node 24 via nvm). Supabase setup: `docs/SUPABASE_SETUP.md` (migrations in `supabase/migrations/`).

## Scripts

| Command                   | Purpose                                      |
| ------------------------- | -------------------------------------------- |
| `npm run dev`             | Dev server with hot reload                   |
| `npm run build` / `start` | Production build / serve                     |
| `npm run test`            | Unit tests (Vitest)                          |
| `npm run test:e2e`        | Browser tests (Playwright, desktop + mobile) |
| `npm run lint`            | ESLint                                       |
| `npm run format`          | Prettier                                     |

## Project structure

Routes live in `src/app/` and stay thin; each page's UI is a `<Page>Screen` in `src/components/<page>/`; shared building blocks are in `src/components/{board,task,app-shell}/`; everything that isn't UI is in `src/lib/`. Full map and a "where do I change…" table: [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md).

## Documentation

Start with the question you have:

| Question                                | Read                                                                                                |
| --------------------------------------- | --------------------------------------------------------------------------------------------------- |
| What can the app do, and what can't it? | [`docs/SPEC.md`](docs/SPEC.md) (known problems at the end)                                          |
| What are we changing next?              | [`docs/OVERHAUL_PLAN.md`](docs/OVERHAUL_PLAN.md)                                                    |
| How is it built?                        | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)                                                      |
| Where is the code for X?                | [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md)                                            |
| What's in the database?                 | [`docs/database/DATABASE.md`](docs/database/DATABASE.md) + [`schema.sql`](docs/database/schema.sql) |
| How do I set up Supabase?               | [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md)                                                  |
| How did it get here?                    | [`docs/HISTORY.md`](docs/HISTORY.md)                                                                |
| How should it look?                     | [`DESIGN.md`](DESIGN.md) (sidecar `.impeccable/design.json`)                                        |
| Who is it for?                          | [`PRODUCT.md`](PRODUCT.md)                                                                          |

`prototype/` holds the pre-implementation mockups from v1.0; the current look is `DESIGN.md`.

# Eisenhower Note

An Eisenhower Decision Matrix + Calendar web app — decide **what** matters in the matrix, commit **when** on the calendar by setting start/end times on a task.

**Live:** https://eisenhower-note.vercel.app · **Version:** v2.0 (2026-09-18: four-page split — Matrix, Notes, Calendar, Dashboard) · **Design:** Departure Board (2026-09-26)

## Features

- **Eisenhower Matrix** — inbox + 4 quadrants (Do / Schedule / Delegate / Delete), drag-and-drop triage and manual reorder (mouse, long-press touch, keyboard), full-screen triage mode (keys 1–4)
- **Notes** — free-form markdown notes with autosave, searchable from the command palette (Ctrl K / ⌘K)
- **Calendar** — custom day/week/month 24h grid, deadline markers, overlapping blocks in side-by-side lanes; schedule tasks via an explicit start/end-time picker (works identically on desktop and phone)
- **Routines** — recurring tasks with per-day check-off (e.g. "take medicine 7am daily"); archive ends a routine but keeps your history; delete is the only eraser
- **Dashboard** — status radar: due & overdue for the week ahead, today's schedule and routine check-offs, export & backup
- **Platform** — email + Google auth, cross-device sync, dark mode, command palette (Ctrl K / ⌘K), PWA, JSON/Markdown/ICS export

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui · dnd-kit · Supabase (Auth + Postgres + RLS + Realtime) · TanStack Query · Zustand · Vitest · Playwright

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in Supabase URL + publishable key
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

## Project structure

Routes live in `src/app/` and stay thin; each page's UI is a `<Page>Screen` in `src/components/<page>/`; shared building blocks are in `src/components/{board,task,app-shell}/`; everything that isn't UI is in `src/lib/`. Full map and a "where do I change…" table: [`docs/PROJECT_STRUCTURE.md`](docs/PROJECT_STRUCTURE.md).

## Documentation

- `docs/PROJECT_STRUCTURE.md` — where code lives and where to make a change
- `DESIGN.md` — visual design system (tokens, components, rules); sidecar in `.impeccable/design.json`
- `PRODUCT.md` — who the product is for and its principles
- `docs/REQUIREMENTS.md` — requirements, acceptance criteria, decisions log (D1–D13)
- `docs/ARCHITECTURE.md` — architecture, ERD, data-access contract, ADRs
- `docs/IMPLEMENTATION_PLAN.md` — milestone history, current status, session resume checklist
- `docs/SUPABASE_SETUP.md` — backend setup from zero
- `prototype/` — pre-implementation UI mockups (static HTML)

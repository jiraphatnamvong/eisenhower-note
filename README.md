# Eisenhower Note

An Eisenhower Decision Matrix + Calendar web app — decide **what** matters in the matrix, commit **when** on the calendar by dragging tasks into time slots.

**Live:** https://eisenhower-note.vercel.app · **Version:** v1.0 (shipped 2026-09-06)

## Features

- **Eisenhower Matrix** — inbox + 4 quadrants (Do / Schedule / Delegate / Delete), drag-and-drop (mouse, long-press touch, keyboard), full-screen triage mode (keys 1–4)
- **Calendar** — custom day/week/month grid, drag-to-timebox from the matrix, deadline markers, overlapping blocks in side-by-side lanes
- **Routines** — recurring tasks with per-day check-off (e.g. "take medicine 7am daily"); archive ends a routine but keeps your history; delete is the only eraser
- **Notes** — Markdown with clickable checklists on every task
- **Review** — weekly dashboard, hours per quadrant, Q2 Focus Score with 8-week trend
- **Platform** — email + Google auth, cross-device sync, dark mode, ⌘K command palette, PWA, JSON/Markdown/ICS export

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

## Documentation

- `docs/REQUIREMENTS.md` — requirements, acceptance criteria, decisions log (D1–D12)
- `docs/DESIGN.md` — wireframes, ERD, ADRs, design language
- `docs/IMPLEMENTATION_PLAN.md` — milestone history, current status, session resume checklist
- `docs/SUPABASE_SETUP.md` — backend setup from zero
- `prototype/` — pre-implementation UI mockups (static HTML)

# Eisenhower Note — Implementation Plan

**Version:** 1.0
**Date:** 2026-09-05
**Status:** M1 complete · M2 next
**Purpose:** resumable plan — any session can pick up from "Current status" below without re-discovering context.

---

## 0. Current status (update this section after every work session)

- ✅ **M1 — Walking skeleton: DONE and verified live** (user signed up, created tasks, 2026-09-05)
- ✅ **M2 — Matrix core: DONE** (2026-09-05) — drag-and-drop (mouse + long-press touch + keyboard via grip handle), task status flow with done animation, `/triage` mode (keys 1–4 / tap), Q1 overload warning, realtime wired.
- ✅ **M3 — Calendar core: DONE** (2026-09-05) — custom day/week/month grid, drag-from-matrix timeboxing, mobile schedule picker, deadline markers, move/resize/unlink, daily/weekly recurrence presets.
- ✅ **M3.5 — Design decisions D10–D12: DONE** (2026-09-06) — overlap lanes, done/archived block styles, routine type with per-day check-off, archive/delete confirm dialogs. Migration `0002_routines.sql` applied.
- ✅ **M4 — Notes & polish: DONE** (2026-09-06) — user verified. Also fixed a font bug found during review: `--font-sans` self-referenced in globals.css, so Geist never applied; now mapped to `var(--font-geist-sans)`.
- ✅ **M5 — Review & export: DONE** (2026-09-06) — `/review` weekly dashboard (hours/quadrant, completions, deleted-win count, routine day counts), Q2 Focus Score + 8-week trend, JSON export + re-import, Markdown export, ICS export.
- ✅ **Phase 4 (testing gate): PASSED** (2026-09-06) — 62 e2e pass / 0 fail (both viewports, production build), axe WCAG 2.1 AA: 0 critical/serious, Lighthouse 95/100/100/100. Bugs fixed: keyboard-DnD collision, mobile review link, AA contrast, Tabs→ToggleGroup semantics. Test accounts `e2e-*@example.com` exist in Supabase (deletable via dashboard → Authentication → Users).
- ✅ **Phase 5 (deploy): SHIPPED** (2026-09-06) — live at https://eisenhower-note.vercel.app (Vercel + Supabase integration, Site URL/redirects configured), tagged **v1.0** on GitHub.

- ✅ **v1.1 — Departure Board redesign: SHIPPED** (2026-09-26) — every page redesigned (see root `DESIGN.md`), code reorganised by page (`docs/PROJECT_STRUCTURE.md`), e2e fixture and timezone flakes fixed. Also ships the post-v1.0 work (four-page split, routines lane, manual reorder, forgot password); 102 unit + 75 e2e pass on a production build. Tagged **v1.1**.

🎉 **v1.0 COMPLETE.** All phases done: Requirements → Design → M1–M5 → Testing gate → Deployment. Future work = §9 deferred list (Google Calendar sync, habit streaks, offline mode, focus timer…).

**Git:** all work committed and pushed to `github.com:jiraphatnamvong/eisenhower-note` (private), branch `main` (2026-09-06).

**Sequencing decision (2026-09-05):** polish after calendar — M4 includes the single big visual polish pass (typography, spacing rhythm, motion, empty states, dark-mode toggle). M1–M3 ship functional, not polished.

**Environment state:**

- Supabase project `aslteupqdgszguqwdslx`; migrations 0001+0002 applied; credentials in `.env.local` (git-ignored). Email confirmation OFF for dev. Production Site URL + redirect URLs configured for https://eisenhower-note.vercel.app. e2e test accounts `e2e-*@example.com` exist (deletable via dashboard → Authentication → Users).
- Playwright system deps **installed** (2026-09-06) — e2e runs locally. Note: user shell is zsh with Node 24 via nvm; `sudo` resets PATH to system Node 18, so root commands need `sudo -E env "PATH=$PATH" ...`.
- Next.js **16.3.4** — has breaking changes vs older Next. Before writing app code, read the relevant guide in `node_modules/next/dist/docs/01-app/` (this is enforced by `AGENTS.md`). Known gotchas already hit: `middleware.ts` → `src/proxy.ts`; `cookies()` is awaited; TanStack Query v5 `mutationFn(variables, context)`.

**Verify-the-app commands:**

```bash
npm run dev        # http://localhost:3000
npm run build      # must pass
npm run lint       # must be clean
npm run test       # unit, must be green
npm run test:e2e   # needs playwright system deps (see above)
```

---

## 1. Reference documents

| Doc                      | What it holds                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| `docs/REQUIREMENTS.md`   | All FRs/NFRs with acceptance criteria, priorities (M/S/C), decisions log D1–D9           |
| `docs/ARCHITECTURE.md`   | Sitemap, wireframes, ERD (§5), data-access contract (§6), ADRs (§7), design tokens (§10) |
| `docs/SUPABASE_SETUP.md` | Backend setup from zero                                                                  |
| `prototype/index.html`   | Approved visual mock — match this look                                                   |
| `prototype/styles.html`  | Chosen style direction (Linear-style minimal + indigo)                                   |

**Design language (locked):** Linear-style minimal, indigo/violet accent, quadrant colors carry meaning (Q1 red, Q2 blue, Q3 amber, Q4 zinc), Geist font, 6–8px radius, subtle shadows, dark-mode first-class. Real shadcn/ui components everywhere except the calendar time grid (custom, ADR-001).

**Architecture (locked):** Next.js 16 App Router (client-heavy, ADR-003) → data-access module `src/lib/data/` (only path to Supabase, ADR-002) → Supabase. TanStack Query for server state, Zustand for UI state. Online-only (D5).

---

## 2. Existing code map (after M1)

> Historical snapshot from M1. The current layout (after the 2026-09-26 refactor) is in [`PROJECT_STRUCTURE.md`](PROJECT_STRUCTURE.md).

```
supabase/migrations/0001_init.sql        # schema + RLS + realtime (applied)
src/proxy.ts                             # session refresh (ex-middleware)
src/lib/supabase/{config,client,server,proxy}.ts
src/lib/data/{types,tasks,blocks,index}.ts  # §6 contract; blocks = stubs for M3
src/lib/hooks/{use-tasks,use-tasks-realtime}.ts
src/lib/store/ui.ts                      # Zustand UI state
src/lib/quadrants.ts                     # quadrant style + formatters
src/app/actions/auth.ts                  # login/signup/signOut server actions
src/app/login/                           # login page + form
src/app/providers.tsx                    # TanStack Query provider
src/components/workspace/                # workspace, app-header, matrix-pane,
                                         # quick-add, quadrant-section, task-card,
                                         # calendar-placeholder, task-sheet
e2e/{auth,tasks}.spec.ts                 # self-skip without credentials
```

---

## 3. Milestone M2 — Matrix core ✅ DONE (shipped in v1.0)

**Requirements covered:** FR-M3, FR-M5, FR-M4, FR-M6, FR-B3, FR-A2

1. **Drag-and-drop between quadrants/inbox** — dnd-kit with Pointer + Touch (long-press) + Keyboard sensors (ADR-004). Drop on a quadrant → `updateTask(id, { quadrant })` with optimistic TanStack Query update. Visual: drop-target highlight, drag overlay card.
2. **Task status flow** — open → in progress → done; archive. Status controls on task card (checkbox) and in task sheet. Done tasks leave the matrix but remain searchable; Q4 archive = "delete is a win" (small celebration, per DESIGN §10 motion).
3. **Triage mode `/triage`** — full-screen route per wireframe DESIGN §3.3: one inbox item at a time, keys 1–4 on desktop, four large buttons on mobile, remaining-count, clean exit when inbox empties.
4. **Overload warning** — Q1 with >5 open tasks shows a warning banner with suggested actions (FR-M6).
5. **Realtime sync** — wire `use-tasks-realtime` to invalidate task queries on Supabase Realtime events (FR-A2); verify two-browser-window sync.
6. **Tests** — unit: quadrant reassignment logic, triage reducer; e2e: drag between quadrants (mouse), triage flow, mobile tap-triage. Update `e2e/tasks.spec.ts`.

**Exit criteria:** all M-priority FR-M* pass acceptance criteria on desktop + mobile viewports; `build`, `lint`, `test` green.

---

## 4. Milestone M3 — Calendar core ✅ DONE (shipped in v1.0)

**Requirements covered:** FR-C1, FR-C2, FR-C3, FR-C4, FR-B4

1. **Custom time grid** (ADR-001): day/week/month views, date-fns for math, design tokens from globals.css, `tabular-nums`. Week view = 24h × 7 columns; day view single column; month view compact with deadline/block dots.
2. **Implement `src/lib/data/blocks.ts`** stubs → real CRUD against `scheduled_blocks`.
3. **Drag-from-matrix timeboxing (FR-C2)** — calendar slots as dnd-kit drop targets; drop → `scheduleTask(taskId, start, duration)`. Blocks render in quadrant color; task cards show scheduled-slot badges.
4. **Mobile schedule picker (FR-B4)** — ⏰ on task card → Sheet bottom sheet (date, start time, duration) → same `scheduleTask()` code path.
5. **Deadline markers (FR-C3)** — tasks with deadlines on calendar; overdue style distinct.
6. **Move/resize/unlink (FR-C4)** — drag block, drag edges, "unlink" keeps task. Undo via TanStack Query mutation rollback toast.
7. **Tests** — unit: slot math (snap to 15/30 min, overlap policy = allow), recurrence expansion (daily/weekly presets, FR-C5); e2e: timebox flow both viewports.

**Exit criteria:** FR-C1–C5 acceptance criteria pass; signature gesture works with mouse and touch.

## 5. Milestone M4 — Notes & polish ✅ DONE (shipped in v1.0)

**Requirements covered:** FR-N1, FR-N2, FR-N3, FR-P2, FR-P3, FR-B5, FR-A3

1. Markdown notes rendering (marked + DOMPurify), clickable `- [ ]` checklists in task sheet
2. ⌘K command palette (shadcn Command): create, triage, schedule, search
3. Full-text search (FR-N3): Postgres `ilike` or `tsvector` — decide at build time; <300ms @ 1k tasks
4. Theme toggle (next-themes), respects OS + manual override
5. PWA: manifest + service worker; offline shows the graceful offline state (FR-A3) — see Next 16 guide `02-guides/progressive-web-apps.md`
6. Real-device pass: iOS Safari + Android Chrome, touch targets, long-press drag feel

## 6. Milestone M5 — Review & export ✅ DONE (shipped in v1.0)

**Requirements covered:** FR-R1, FR-R2, FR-P1, FR-C6

1. `/review` weekly dashboard: hours per quadrant, completions, "deleted = win" count
2. Q2 Focus Score = Q2 scheduled hours / total scheduled hours, 8-week trend (shadcn charts block)
3. Export: JSON (full fidelity, re-importable) + Markdown (human-readable) + ICS for blocks

## 7. Phase 4 — Testing gate

- Unit coverage ≥80% on `src/lib/data/` and `src/lib/quadrants.ts`
- Full Playwright suite green at both viewports (needs system deps or CI)
- axe accessibility audit; graceful-offline test (NFR-2); keyboard-only walkthrough (NFR-3)
- Lighthouse ≥ 90

## 8. Phase 5 — Deployment

1. Vercel project linked to repo; env vars `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publishable key) set in Vercel
2. Supabase Auth → Site URL + redirect URLs updated to production domain
3. Tag `v1.0`

## 9. Deferred to v2 (do not build)

Google Calendar two-way sync (FR-C7), Google OAuth login (needs Google Cloud setup — docs/SUPABASE_SETUP.md §6), focus timer, full RRULE recurrence, offline mode (behind `src/lib/data/`), task templates, daily shutdown prompt.

---

## 10. Session resume checklist (for any future session)

1. Read this file's §0 (current status) and §2 (code map)
2. Read `docs/ARCHITECTURE.md` sections relevant to the current milestone
3. Read `AGENTS.md` — Next 16 rule: consult `node_modules/next/dist/docs/` before writing app code
4. Confirm `npm run build && npm run test` pass before starting new work
5. Update §0 after the session

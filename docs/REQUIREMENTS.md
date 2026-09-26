# Eisenhower Note — Requirements Document

**Version:** 1.0 (Shipped)
**Date:** 2026-09-05 (updated 2026-09-06)
**Status:** ✅ All M-priority requirements implemented, tested, and shipped as v1.0 — https://eisenhower-note.vercel.app. v1.1 (2026-09-26) adds the post-v1.0 work (four pages, routines lane, manual reorder, forgot password) and the Departure Board redesign.

---

## 1. Overview

### 1.1 What this product is

A web app that combines two tools into one workflow:

1. **Eisenhower Matrix** — decide what matters by sorting tasks into four quadrants (urgent × important).
2. **Calendar** — commit time to what matters by placing tasks into real time slots.

The connection between them is the core value: **drag a task from a quadrant onto the calendar to timebox it.** Priorities without scheduled time don't get done; this app closes that gap.

### 1.2 Problems it solves

| #   | Problem                                                               | How we solve it                                       |
| --- | --------------------------------------------------------------------- | ----------------------------------------------------- |
| P1  | Task lists grow forever because capturing is easy but deciding is not | Inbox + fast triage flow (FR-M4)                      |
| P2  | Important-but-not-urgent work never gets scheduled                    | Drag-to-timebox (FR-C2), Q2 Focus Score (FR-R2)       |
| P3  | Users firefight urgent tasks and neglect what prevents future crises  | Quadrant analytics + overload warnings (FR-M6, FR-R1) |
| P4  | Context (notes, links, checklists) lives separately from the task     | Rich notes on every task (FR-N1)                      |

### 1.3 Goals (measurable)

- **G1:** Capture a task in under 3 seconds (one input, no required fields).
- **G2:** Triage an inbox item in under 3 seconds (keyboard or one tap).
- **G3:** Timebox a task in one gesture (drag) or two taps (mobile).
- **G4:** Works identically on desktop and mobile browsers.

### 1.4 Out of scope for v1

- Team collaboration / shared matrices (single-user per account)
- Full project management (Gantt charts, dependencies, sprints)
- Sync with external calendar providers like Google/Outlook (v2)
- **Offline use** — v1 requires an internet connection (decided; see §5). The data layer is designed so offline support can be added later without rewriting the UI.

---

## 2. Users & User Stories

### 2.1 Personas

| Persona                          | Need                                 | Device                           |
| -------------------------------- | ------------------------------------ | -------------------------------- |
| **Overwhelmed knowledge worker** | See what to drop; protect focus time | Desktop at work, phone on the go |
| **Student**                      | Deadlines + study blocks             | Mostly phone                     |
| **Freelancer**                   | Juggle clients; protect deep work    | Both                             |

### 2.2 User stories

**Capture & triage**

- **US-1:** I can dump a task into an inbox in seconds without classifying it.
- **US-2:** I can triage inbox items into quadrants with a fast keyboard flow (desktop) or one-tap buttons (mobile).
- **US-3:** I can drag tasks between quadrants to re-prioritize.

**Scheduling**

- **US-4:** I can place a task onto a calendar time slot, linking the two.
- **US-5:** Tasks with deadlines appear on the calendar automatically.
- **US-6:** I see my day and week with events and task blocks together.

**Notes**

- **US-7:** Every task can carry Markdown notes, checklists, and links.
- **US-8:** I can set a deadline and estimated duration per task.

**Review**

- **US-9:** A weekly view shows where my time went across the four quadrants.
- **US-10:** Deleting/archiving a Quadrant 4 task feels like a win, not a failure.

**Anywhere access**

- **US-11:** I can capture and check tasks from my phone; everything syncs to my desktop (requires connection).

---

## 3. Functional Requirements

**Priority legend:** **M** = Must have (v1 cannot ship without it) · **S** = Should have (v1.1) · **C** = Could have (v2+)

### 3.1 Eisenhower Matrix

| ID    | Requirement                                                                                                                                   | Priority | Acceptance criteria                                                                                                       |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| FR-M1 | Four quadrants: **Do** (urgent + important), **Schedule** (important, not urgent), **Delegate** (urgent, not important), **Delete** (neither) | M        | 2×2 grid renders on desktop; stacked or tabbed layout on mobile                                                           |
| FR-M2 | Unsorted **Inbox** is the default destination for new tasks                                                                                   | M        | New task created with one click/keystroke lands in Inbox with no required fields beyond title                             |
| FR-M3 | Drag-and-drop tasks between Inbox and quadrants                                                                                               | M        | Works with mouse; works with touch (see FR-B3)                                                                            |
| FR-M4 | **Quick-triage mode**: one inbox item at a time, full-screen                                                                                  | M        | Desktop: keys 1–4 assign quadrant; mobile: four large buttons; item count visible; mode exits cleanly when inbox is empty |
| FR-M5 | Task states: open → in progress → done; plus archived                                                                                         | M        | State change available from task card and detail view; done tasks leave the matrix but stay searchable                    |
| FR-M6 | Overload warning when a quadrant exceeds a threshold                                                                                          | S        | Q1 with > 5 open tasks shows a visible warning with suggested actions                                                     |

### 3.2 Calendar

| ID    | Requirement                                                                                                     | Priority | Acceptance criteria                                                                                            |
| ----- | --------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------- |
| FR-C1 | Day / week / month views                                                                                        | M        | All three views work on desktop; day and week (condensed) work on 360px-wide screens                           |
| FR-C2 | **Timeboxing**: drag a task from the matrix onto a calendar slot → creates a scheduled block linked to the task | M        | Block shows task title + quadrant color; task shows its scheduled slot(s); works via touch alternative (FR-B4) |
| FR-C3 | Tasks with deadlines appear as markers on the calendar                                                          | M        | Deadline visible in day/week/month views; overdue deadlines are visually distinct                              |
| FR-C4 | Move, resize, or unlink scheduled blocks                                                                        | M        | Unlinking removes the block but keeps the task; all operations undoable                                        |
| FR-C5 | Recurring scheduled blocks — **daily and weekly presets only** (decided)                                        | S        | User picks "none / daily / weekly"; no custom rules in v1                                                      |
| FR-C6 | Export scheduled blocks as ICS file                                                                             | S        | File imports correctly into Google/Apple Calendar                                                              |
| FR-C7 | Two-way sync with Google Calendar                                                                               | C        | —                                                                                                              |

### 3.3 Tasks & Notes

| ID    | Requirement                                                                                   | Priority | Acceptance criteria                                                         |
| ----- | --------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------- |
| FR-N1 | Task fields: title (required), notes (Markdown), quadrant, deadline, estimated duration, tags | M        | All fields editable in a detail panel; Markdown rendered safely (sanitized) |
| FR-N2 | Checklists inside task notes                                                                  | S        | `- [ ]` items are clickable and persist state                               |
| FR-N3 | Full-text search across titles and notes                                                      | S        | Results in under 300ms with 1,000 tasks                                     |
| FR-N4 | Task templates (e.g., "Weekly review")                                                        | C        | —                                                                           |

### 3.4 Review & Analytics

| ID    | Requirement                                                              | Priority | Acceptance criteria                                     |
| ----- | ------------------------------------------------------------------------ | -------- | ------------------------------------------------------- |
| FR-R1 | Weekly dashboard: hours and completed tasks per quadrant                 | S        | Matches actual scheduled-block data; readable on mobile |
| FR-R2 | **Q2 Focus Score**: % of scheduled time in Quadrant 2, with weekly trend | S        | Definition documented in-app; trend shows last 8 weeks  |
| FR-R3 | Daily shutdown prompt: review tomorrow's Q1/Q2                           | C        | —                                                       |

### 3.5 Accounts & Sync

| ID    | Requirement                                                                   | Priority | Acceptance criteria                                                                                  |
| ----- | ----------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------- |
| FR-A1 | Sign-up / login via **email + password and Google** (Supabase Auth) — decided | M        | Both methods work on desktop and mobile; session persists across reloads and devices                 |
| FR-A2 | Data syncs across devices (online)                                            | M        | Change on phone appears on desktop within 10s                                                        |
| FR-A3 | Graceful offline behavior                                                     | M        | With no connection, the app shows a clear "offline" state instead of breaking or losing entered data |

### 3.6 Cross-Device & Mobile (must work on PC and mobile)

| ID    | Requirement                                                                                                | Priority | Acceptance criteria                                                                                                                |
| ----- | ---------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| FR-B1 | **Responsive layout**: full functionality on desktop (≥1024px), tablet (768–1023px), and phone (360–767px) | M        | No horizontal scrolling; all features reachable on every breakpoint; matrix uses tabs or stacking on phone                         |
| FR-B2 | **Touch-first interactions**: all targets ≥ 44×44px on touch screens                                       | M        | Passes manual test on a real phone (iOS Safari + Android Chrome)                                                                   |
| FR-B3 | Touch drag-and-drop between quadrants                                                                      | M        | Long-press to pick up, drag to drop (dnd-kit touch sensors)                                                                        |
| FR-B4 | Mobile timeboxing alternative to drag: tap task → "Schedule" → pick day/time                               | M        | Because precise drag onto a small time grid is unreliable on phones, a picker flow must exist and produce the same result as FR-C2 |
| FR-B5 | Installable PWA (add to home screen)                                                                       | S        | Launches full-screen; shell loads and shows the offline state when disconnected (per FR-A3)                                        |

### 3.7 Platform

| ID    | Requirement                                          | Priority | Acceptance criteria                                         |
| ----- | ---------------------------------------------------- | -------- | ----------------------------------------------------------- |
| FR-P1 | Data export: JSON (full) + Markdown (human-readable) | M        | Export downloads; re-import of JSON restores data           |
| FR-P2 | Light and dark theme                                 | M        | Respects OS preference by default; manual override persists |
| FR-P3 | Command palette (⌘K / Ctrl-K)                        | S        | Create, triage, schedule, search from keyboard              |

---

## 4. Non-Functional Requirements

| ID    | Category      | Requirement                                                                                                     | How we verify                         |
| ----- | ------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| NFR-1 | Performance   | First load < 2s on 4G; interactions < 100ms with 1,000 tasks                                                    | Lighthouse ≥ 90; profiling test       |
| NFR-2 | Connectivity  | v1 requires a connection (decided: online-only); app must degrade gracefully with a clear offline state (FR-A3) | Playwright test with network disabled |
| NFR-3 | Usability     | Core flows (capture, triage, timebox) fully keyboard-operable on desktop                                        | Keyboard-only walkthrough test        |
| NFR-4 | Accessibility | WCAG 2.1 AA contrast; focus visible; drag-and-drop has keyboard/tap alternatives                                | axe audit in CI                       |
| NFR-5 | Privacy       | Task content never sent to third-party analytics                                                                | Dependency audit                      |
| NFR-6 | Compatibility | Chrome, Firefox, Safari, Edge (latest 2 versions) on desktop; iOS Safari and Android Chrome on mobile           | Playwright cross-browser suite        |
| NFR-7 | Reliability   | No data loss on refresh — server is source of truth; unsent input is preserved locally until submitted          | Refresh test mid-edit                 |
| NFR-8 | Security      | Row-level security in Supabase: users can only access their own data                                            | RLS policy tests                      |

---

## 5. Tech Stack (Decided)

| Layer          | Choice                                                                                 | Why                                                                                                                    |
| -------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Language       | **TypeScript** (strict)                                                                | Safety across UI + data layer                                                                                          |
| Framework      | **Next.js 15 (App Router) + React 19**                                                 | Team familiarity (decided); SSR is unused since the app sits behind auth, but one framework covers future public pages |
| Styling        | **Tailwind CSS v4 + shadcn/ui**                                                        | Mobile-first responsive utilities; accessible components (dialogs, popovers, ⌘K palette) for free                      |
| Drag & drop    | **dnd-kit** (mouse + touch + keyboard sensors)                                         | Covers FR-M3, FR-B3, NFR-4 alternatives                                                                                |
| Calendar       | **Custom day/week grid** (date-fns), built from shadcn primitives                      | shadcn's calendar is only a date picker; the drag-from-matrix time grid is the core differentiator and must be ours    |
| Auth + backend | **Supabase** (Auth + Postgres + Realtime)                                              | Accounts and cross-device sync (FR-A*) without operating a custom backend                                              |
| Data access    | **TanStack Query → Supabase directly**, behind a single data-access module             | Online-only (decided); the module boundary keeps a future offline/cache layer possible without UI rewrites             |
| State          | **Zustand** (UI state) + TanStack Query (server state)                                 | Minimal boilerplate; sync-friendly                                                                                     |
| Notes editor   | Markdown textarea + marked/DOMPurify (TipTap later if needed)                          | Avoid editor bloat in v1                                                                                               |
| Testing        | **Vitest + Testing Library** (unit) · **Playwright** (e2e, desktop + mobile viewports) | Covers NFR verification                                                                                                |
| Quality        | ESLint, Prettier, Husky pre-commit                                                     | Baseline hygiene                                                                                                       |

**Key decisions (all locked):**

- **Next.js (decided: team familiarity)** — the app is an authenticated, fully client-interactive SPA in practice; App Router is used lightly (mostly client components). Supabase remains the only backend; no Route Handlers for app data.
- **Accounts from day one** — sync across devices is a core promise (US-11), not an afterthought.
- **Online-only (decided)** — Supabase is the single source of truth; no local DB or sync engine. Data conflicts are structurally impossible. Trade-off accepted: app requires a connection; offline support can be added later behind the data-access module.
- **shadcn/ui** for general UI — its calendar is only a date picker, so the day/week **time grid is custom-built** (the one place we don't take a library shortcut).
- **Recurrence = daily/weekly presets only** (decided).
- **Auth = email + password + Google sign-in** (decided).
- **Responsive web, no native app** — one codebase serves PC and mobile (FR-B1).

---

## 6. Differentiating Features ("cool ideas")

1. **Inbox Zero triage mode** — one task, four keys/buttons, done in seconds (FR-M4).
2. **Drag-to-timebox** — the signature gesture linking matrix and calendar (FR-C2).
3. **Q2 Focus Score** — weekly % of time on important-not-urgent work, trended (FR-R2). This gamifies the behavior the matrix is actually about.
4. **Overload alarms** — "Q1 has 7 tasks — schedule, delegate, or delete some?" (FR-M6).
5. **Deadline pressure** — unscheduled tasks with approaching deadlines pulse on the matrix.
6. **Focus timer** — start a timer on a scheduled block; on finish, log actual vs. estimated duration (v1.1).
7. **"Delete is a win"** — archiving Q4 tasks counts as progress in the weekly review.
8. **No lock-in** — JSON/Markdown/ICS export (FR-P1, FR-C6).

---

## 7. SDLC Roadmap

| Phase                         | Deliverable                                                                                                                                                          | Exit criteria                               |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **1. Requirements** (current) | This document                                                                                                                                                        | Approved by stakeholder                     |
| **2. Design**                 | Wireframes for all breakpoints (matrix, calendar, triage mode); data model (ERD); API/data-access module design; ADRs (custom calendar grid, online-only data layer) | Design approved; work estimable             |
| **3. Implementation**         | Milestones below                                                                                                                                                     | All M-priority FRs pass acceptance criteria |
| **4. Testing**                | Unit ≥ 80% coverage on data-access layer; Playwright e2e for core flows on desktop **and mobile viewports**; graceful-offline test; axe accessibility audit          | Green CI; no P0/P1 bugs open                |
| **5. Deployment**             | PWA deployed on **Vercel** + Supabase project; versioned releases                                                                                                    | v1.0 tagged and live                        |
| **6. Maintenance**            | Feedback triage, bugfix cadence, v2 scoping (Google Calendar sync, focus timer, offline support)                                                                     | —                                           |

### Implementation milestones (Phase 3 preview)

- **M1 — Walking skeleton:** Next.js + Tailwind + shadcn app shell; Supabase auth (email + Google, FR-A1); database schema + RLS policies; data-access module + TanStack Query; task CRUD in a static 2×2 grid; responsive shell from day one (mobile-first CSS, not retrofitted)
- **M2 — Matrix core:** drag-and-drop incl. touch (FR-M3, FR-B3); inbox (FR-M2); quick-triage mode (FR-M4); task states (FR-M5)
- **M3 — Calendar core:** day/week/month views (FR-C1); timeboxing via drag + mobile picker (FR-C2, FR-B4); deadline markers (FR-C3); move/resize/unlink (FR-C4)
- **M4 — Notes & polish:** Markdown notes (FR-N1); themes (FR-P2); command palette (FR-P3); PWA (FR-B5); graceful offline state (FR-A3); responsive hardening on real devices
- **M5 — Review & export:** weekly dashboard (FR-R1); Q2 Focus Score (FR-R2); JSON/Markdown export (FR-P1)

---

## 8. Decisions Log

| #   | Question                                | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Date       |
| --- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| D1  | Local-first or accounts?                | **Accounts from day one** (Supabase)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-09-05 |
| D2  | Component library?                      | **shadcn/ui** (Radix + Tailwind)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-09-05 |
| D3  | Calendar grid?                          | **Custom-built** day/week grid                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 2026-09-05 |
| D4  | Recurrence scope?                       | **Daily/weekly presets only**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-09-05 |
| D5  | Sync conflicts / offline?               | **Online-only**; server is source of truth; graceful offline state; offline support deferred behind data-access module                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-09-05 |
| D6  | Auth methods?                           | **Email + password, Google sign-in**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-09-05 |
| D7  | Mobile strategy?                        | **Responsive web app (PWA)**, no native shell                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-09-05 |
| D8  | Framework: Vite or Next.js?             | **Next.js (App Router, v16)** — team familiarity; Supabase remains the only backend                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-09-05 |
| D9  | Visual design language?                 | **Linear-style minimal + indigo/violet accent**; real shadcn/ui components; tokens in DESIGN.md §10                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-09-05 |
| D10 | Overlapping calendar blocks?            | **Side-by-side lanes** (Google Calendar style); pure lane-assignment function + tests                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-09-05 |
| D11 | Blocks of done/archived tasks?          | **Blocks never auto-remove.** Done → muted ✓ style; archived → hollow/dashed style; past and future alike. Removal only via explicit unlink (✕) on the block. One-off task done/archived with future blocks → toast offers optional one-click "Remove future blocks".                                                                                                                                                                                                                                                                                                                            | 2026-09-05 |
| D12 | Ongoing routines (e.g. daily medicine)? | **Explicit task type: `task` or `routine`, in v1.** Routines also get `repeats` = `daily` or `weekly`. A routine never completes: **✓ = "done today"** (logged in `task_completions`), stays in matrix, reopens tomorrow. **Archive = end routine**: confirm dialog, future projection stops, past blocks + completion history stay as record. **Delete = erase everything** (task + all blocks + all history) with permanent-deletion confirm. **Unlink ✕ on a recurring block removes the whole series** (no per-occurrence exceptions in v1). Un-archive resumes projection from that day on. | 2026-09-05 |
| D13 | Visual redesign?                        | **Departure Board design system** replaces D9 (Linear-style + indigo). Every page redesigned via the Impeccable skill; features and behaviour unchanged (e2e suite as the spec). Tokens and rules: root `DESIGN.md`.                                                                                                                                                                                                                                                                                                                                                                             | 2026-09-26 |

No open questions remain. Next phase: **Design** (see §7).

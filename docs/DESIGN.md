# Eisenhower Note — Design Document

**Version:** 0.1
**Date:** 2026-09-05
**Status:** Design phase (SDLC Stage 2)
**Input:** [REQUIREMENTS.md](REQUIREMENTS.md) v0.3 (requirements referenced below as FR-_, NFR-_, US-*)

---

## 1. Architecture Overview

```
┌────────────────────────────────────────────────────────────┐
│                     Next.js 15 (Vercel)                    │
│                                                            │
│  App Router shell (server) ── auth guard, theme, metadata  │
│  └── Workspace (client components, "use client")           │
│        ├── Zustand        — UI state (drag, panels, view)  │
│        ├── TanStack Query — server state + cache           │
│        └── data-access module — all reads/writes           │
│                    │                                       │
└────────────────────┼───────────────────────────────────────┘
                     ▼
            ┌─────────────────┐
            │    Supabase     │
            │  Auth (email +  │
            │   Google)       │
            │  Postgres + RLS │
            │  Realtime       │
            └─────────────────┘
```

**Principles:**

- The app is behind auth → no SEO/SSR value; App Router is used lightly. Server components handle the auth shell; everything interactive is a client component (ADR-003).
- **All** data access goes through one module (`src/lib/data/`) (ADR-002). Components never call Supabase directly — this is what keeps a future offline layer possible.
- Supabase Realtime pushes changes from other devices into the TanStack Query cache (FR-A2).

---

## 2. Sitemap & Navigation

**v2 (2026-09-18): split into four pages** — the single workspace became cluttered; scheduling moved from drag-to-timebox to explicit start/end fields on the task (user decision). Drag-and-drop remains only inside the matrix (quadrant moves + manual reorder). Navigation: slim left sidebar on desktop, bottom tab bar on phones.

| Route        | Content                                             | Access |
| ------------ | --------------------------------------------------- | ------ |
| `/login`     | Email + password and Google sign-in                 | public |
| `/`          | **Matrix**: inbox + quadrants                       | authed |
| `/notes`     | **Notes**: free-form markdown notes (list + editor) | authed |
| `/calendar`  | **Calendar**: day/week/month grids, read-rendered   | authed |
| `/dashboard` | **Dashboard**: status radar (due & overdue, today)  | authed |
| `/triage`    | Full-screen Inbox Zero mode                         | authed |
| `/review`    | Redirects to `/dashboard`                           | authed |

Task detail is a **slide-over panel** available on every page (not a route). Offline is an **overlay state**, not a page (FR-A3).

---

## 3. Wireframes

### 3.1 Workspace — desktop (≥1024px)

```
┌──────────────────────────────────────────────────────────────────┐
│ ≡ Eisenhower Note    [+ New task]   🔍  ⌘K   📊 Review   ⚙  👤  │
├───────────────────────────────┬──────────────────────────────────┤
│  INBOX (3)                    │  CALENDAR    [Day|Week|Month]    │
│  ┌─────────────────────────┐  │  ◀ Wk 36 · Sep 1–7, 2026 ▶      │
│  │ Renew passport          │  │ ┌────┬────┬────┬────┬────┐       │
│  └─────────────────────────┘  │ │Mon │Tue │Wed │Thu │Fri │       │
│ ┌──────────────┬──────────────┤ │    │    │    │    │    │       │
│ │ 1 · DO       │ 2 · SCHEDULE │ │ 9:00┌─────────┐          │      │
│ │  (2)         │  (4)         │ │     │▓▓ Q2:   │  ← drag  │      │
│ │ ┌──────────┐ │ ┌──────────┐ │ │     │▓▓ report│   target │      │
│ │ │⚠ Fix bug │ │ │▓ Report  │─┼─┼────▶└─────────┘          │      │
│ │ │  deadline│ │ │  Q2      │ │ │10:00                     │      │
│ │ └──────────┘ │ └──────────┘ │ │     │  • deadline: taxes │      │
│ │              │              │ │     │    (marker, FR-C3) │      │
│ ├──────────────┼──────────────┤ │     │                    │      │
│ │ 3 · DELEGATE │ 4 · DELETE   │ │     │                    │      │
│ │  (1)         │  (2)         │ │     └────────────────────┘      │
│ └──────────────┴──────────────┘ │                                  │
└─────────────────────────────────┴──────────────────────────────────┘
```

- Quadrant colors: Q1 red / Q2 blue / Q3 amber / Q4 gray; scheduled blocks inherit quadrant color (FR-C2).
- Drag sources: task cards in any quadrant/inbox. Drop targets: other quadrants (re-triage) or calendar slots (timebox).

### 3.2 Workspace — mobile (360–767px)

```
┌─────────────────────────────┐
│ ☰   Eisenhower Note    + ⌘K │
│ [ Matrix ] [ Calendar ]     │  ← tabs (FR-B1)
├─────────────────────────────┤
│ INBOX (3) ▾                 │
│ ┌─────────────────────────┐ │
│ │ Renew passport      ⏰  │ │  ← tap ⏰ → schedule picker
│ └─────────────────────────┘ │     (FR-B4 mobile timeboxing)
│ ┌─ 1 · DO (2) ────────────┐ │
│ │ ⚠ Fix bug               │ │
│ └─────────────────────────┘ │
│ [ 2 · Schedule (4) ]        │  ← quadrants as stacked
│ [ 3 · Delegate (1) ]        │    collapsible sections
│ [ 4 · Delete (2) ]          │
└─────────────────────────────┘
```

Mobile timeboxing picker (FR-B4):

```
┌─────────────────────────────┐
│ Schedule "Renew passport"   │
│ Date: [ Tue, Sep 8      ▾ ] │  ← shadcn date picker
│ Time: [ 09:00 ]  Duration:  │
│       [ 1h ▾]               │
│        [ Cancel ] [ Save ]  │
└─────────────────────────────┘
```

### 3.3 Triage mode (`/triage`, FR-M4)

```
┌─────────────────────────────────────────┐
│  Inbox: 7 remaining            ✕ exit   │
│                                         │
│        ┌─────────────────────┐          │
│        │  "Renew passport"   │          │
│        └─────────────────────┘          │
│                                         │
│  ┌───────────┐ ┌───────────┐            │
│  │ [1] DO    │ │ [2] SCHED.│            │
│  │ urgent +  │ │ important │            │
│  │ important │ │ not urgent│            │
│  ├───────────┤ ├───────────┤            │
│  │ [3] DELEG.│ │ [4] DELETE│            │
│  │ urgent    │ │ neither   │            │
│  └───────────┘ └───────────┘            │
│                                         │
│   desktop: keys 1-4 · mobile: tap       │
└─────────────────────────────────────────┘
```

### 3.4 Task detail — slide-over panel (FR-N1)

```
                    ┌───────────────────────┐
                    │ Title .............. ✕│
                    │ Quadrant: [2 ▾]       │
                    │ Deadline: [date]      │
                    │ Est. duration: [1h ▾] │
                    │ Tags: [+ add]         │
                    │ Scheduled: Tue 9:00   │
                    │  (+ add another slot) │
                    │ ───────────────────── │
                    │ Notes (Markdown):     │
                    │ ┌───────────────────┐ │
                    │ │ - [ ] draft       │ │
                    │ │ - [ ] review      │ │
                    │ └───────────────────┘ │
                    │ [Archive] [Done ✓]    │
                    └───────────────────────┘
```

### 3.5 Review (`/review`, v1.1, FR-R1/R2)

```
┌─────────────────────────────────────────┐
│  Week of Sep 1 ◀ ▶                      │
│  Q2 Focus Score:  42%  ▁▃▅▃▆▅▂▅ (8wk)   │
│  Hours per quadrant:                    │
│   Q1 ████████ 8h · Q2 ██████ 6h         │
│   Q3 ██ 2h      · Q4 —                  │
│  Completed: 9 · Deleted (win!): 3       │
└─────────────────────────────────────────┘
```

---

## 4. Responsive Behavior

| Breakpoint | Width      | Layout                                                                                             |
| ---------- | ---------- | -------------------------------------------------------------------------------------------------- |
| Phone      | 360–767px  | Workspace = tabs (Matrix / Calendar); quadrants stacked collapsible; timeboxing via picker (FR-B4) |
| Tablet     | 768–1023px | Split view allowed; narrower matrix pane                                                           |
| Desktop    | ≥1024px    | Full split view; drag-to-timebox primary gesture                                                   |

- All interactive targets ≥ 44×44px on touch (FR-B2).
- Touch DnD: long-press to lift (dnd-kit `TouchSensor`, ADR-004).
- Mobile-first CSS from M1; Playwright runs e2e at 390×844 and 1440×900.

---

## 5. Data Model (Supabase Postgres)

```
┌─────────────────────────────┐
│ auth.users (Supabase-owned) │
└──────────────┬──────────────┘
               │ 1:N
┌──────────────▼──────────────┐         ┌─────────────────────────┐
│ tasks                       │ 1:N     │ scheduled_blocks        │
│ ─────────────────────────── │────────▶│ ─────────────────────── │
│ id          uuid PK         │         │ id            uuid PK   │
│ user_id     uuid FK →auth   │         │ task_id       uuid FK   │
│ title       text NOT NULL   │         │ user_id       uuid FK   │
│ notes_md    text            │         │ start_at      timestamptz│
│ quadrant    smallint 0–4    │  ← 0 = inbox                     │
│ status      enum            │  ← open | in_progress | done | archived
│ deadline    date NULL       │         │ end_at        timestamptz│
│ est_minutes smallint NULL   │         │ recurrence    enum       │
│ position    float8 NOT NULL │  ← manual order within a quadrant
│ created_at  timestamptz     │         │   none|daily|weekly      │
│ updated_at  timestamptz     │         │ created_at    timestamptz│
└───────┬─────────────────────┘         └─────────────────────────┘
        │ N:M
┌───────▼─────────┐   ┌─────────────────┐
│ task_tags       │──▶│ tags            │
│ task_id, tag_id │   │ id, user_id,    │
└─────────────────┘   │ name, color     │
                      └─────────────────┘
┌─────────────────────────┐
│ notes                   │  ← v2: free-form markdown notes
│ id, user_id, title,     │
│ content_md, timestamps  │
└─────────────────────────┘
```

- **RLS:** every table has `user_id = auth.uid()` policies for select/insert/update/delete (NFR-8).
- Indexes: `(user_id, quadrant, status)`, `(user_id, deadline)`, `(user_id, start_at)`, `(user_id, occurrence_date)`, notes `(user_id, updated_at desc)`.
- Full DB DDL + RLS policies are an M1 deliverable.

---

## 6. Data-Access Module (`src/lib/data/`)

Single module boundary (ADR-002). TanStack Query wraps every function.

```ts
// tasks
listTasks(): Promise<Task[]>                       // queryKey: ['tasks']
createTask(input: { title: string }): Promise<Task>
updateTask(id, patch): Promise<Task>               // triage, edits, status
// scheduled blocks
listBlocks(weekStart: Date): Promise<Block[]>      // queryKey: ['blocks', week]
scheduleTask(taskId, start, durationMin): Promise<Block>
moveBlock(id, start, end): Promise<Block>
unlinkBlock(id): Promise<void>                     // keeps task (FR-C4)
// export
exportJson(): Promise<Blob>                        // FR-P1
exportMarkdown(): Promise<Blob>
```

**Cross-device sync (FR-A2):** a Supabase Realtime subscription on `tasks`/`scheduled_blocks` invalidates the corresponding query keys — the other device re-fetches and updates within ~1–2s (well inside the 10s requirement).

---

## 7. ADRs (Architecture Decision Records)

### ADR-001 — Custom calendar time grid

- **Context:** FR-C2 requires dragging tasks from outside the calendar into time slots; shadcn's calendar is a date picker; FullCalendar's external-drag UX is clunky and theming fights shadcn.
- **Decision:** Build day/week/month grid from shadcn primitives + date-fns; dnd-kit provides the cross-pane drag.
- **Consequences:** ~1 week of extra build; full control over the signature interaction and styling. Mitigation: keep the grid strictly presentational, all logic in hooks.

### ADR-002 — Online-only data layer behind a single module

- **Context:** Decided online-only (D5). Risk: offline demand appears post-launch.
- **Decision:** All reads/writes through `src/lib/data/`; TanStack Query for caching; no component calls Supabase directly.
- **Consequences:** Conflicts structurally impossible; offline can later be added inside the module (e.g., Dexie-backed) without touching UI.

### ADR-003 — Next.js used client-heavy

- **Context:** Team familiarity drove Next.js (D8), but the app is authenticated and fully interactive — SSR adds nothing.
- **Decision:** Server components limited to the auth shell/layout/metadata; all feature UI is client components. No Route Handlers for app data — Supabase is the only backend.
- **Consequences:** Simple mental model for the team; if public pages appear later (landing, shared views), the framework already supports SSR.

### ADR-004 — Drag-and-drop strategy

- **Context:** Must work with mouse, touch, and keyboard (NFR-4), plus a mobile picker alternative (FR-B4).
- **Decision:** dnd-kit with Pointer, Touch (long-press), and Keyboard sensors; drop targets = quadrants + calendar slots. On phone breakpoints, the schedule picker is the primary timeboxing path.
- **Consequences:** Accessible DnD without custom sensor code; picker flow reuses `scheduleTask()` — same code path as drag (single source of truth).

---

## 8. Interaction Spec (summary)

| Action            | Desktop                          | Mobile                                     |
| ----------------- | -------------------------------- | ------------------------------------------ |
| New task          | `+` button, `N` key, ⌘K          | `+` FAB                                    |
| Triage quadrant   | Drag, or keys 1–4 in triage mode | Long-press drag, or buttons in triage mode |
| Timebox           | Drag onto calendar slot          | Tap ⏰ → picker                            |
| Move/resize block | Drag / drag edge                 | Drag / picker edit                         |
| Task detail       | Click card → slide-over          | Tap card → full-sheet                      |
| Complete          | `E` key or checkbox              | Checkbox                                   |

---

## 9. Traceability

| Design element                             | Requirements               |
| ------------------------------------------ | -------------------------- |
| Workspace split view + tabs                | FR-M1, FR-C1, FR-C2, FR-B1 |
| Triage screen                              | FR-M4                      |
| Slide-over task panel                      | FR-N1, FR-N2               |
| Mobile picker                              | FR-B4                      |
| `scheduled_blocks` table + recurrence enum | FR-C2, FR-C4, FR-C5        |
| Realtime invalidation                      | FR-A2                      |
| Offline overlay                            | FR-A3, NFR-2               |
| RLS policies                               | NFR-8                      |
| Quadrant colors / counts / warnings        | FR-C2, FR-M6               |

## 10. Design Language (decided 2026-09-05)

**Direction: Linear-style minimal with an indigo/violet accent** (chosen from `prototype/styles.html` comparison).

### Tokens

| Token                | Light                          | Dark                   |
| -------------------- | ------------------------------ | ---------------------- |
| Background           | `#fafafa` (zinc-50)            | `#09090b` (zinc-950)   |
| Surface              | `#ffffff`                      | `#131316`              |
| Border               | `#e4e4e7` (zinc-200)           | `#27272a` (zinc-800)   |
| **Accent (primary)** | `#6366f1` (indigo-500)         | `#818cf8` (indigo-400) |
| Q1 Do                | red-600 / left-edge on cards   | red-400                |
| Q2 Schedule          | blue-600 / left-edge on cards  | blue-400               |
| Q3 Delegate          | amber-600 / left-edge on cards | amber-400              |
| Q4 Delete            | zinc-400, de-emphasized text   | zinc-500               |

- **Radius:** 6–8px cards, 12px containers. **Shadows:** subtle, single-layer.
- **Typography:** Inter or Geist; `tabular-nums` for calendar times; 11–12px uppercase tracking-wide section labels.
- **Color discipline:** base UI stays neutral; color carries _meaning_ (quadrants, deadlines, the one accent). No decorative color.
- **Motion:** 150–200ms ease-out transitions; spring physics on drag-and-drop; check animation on task completion; small celebration on Q4 "delete is a win".
- **Dark mode:** first-class, via shadcn CSS variables; respects OS preference with manual override (FR-P2).

### Components

All general UI uses **real shadcn/ui components** (Button, Dialog, Sheet for the task slide-over and mobile schedule picker, Command for ⌘K, Popover, Select, Tabs, Calendar date-picker), themed to the tokens above via CSS variables. Only the calendar **time grid** is custom (ADR-001), styled with the same tokens so it looks native.

## 11. Exit Criteria for Design Phase

- [x] Sitemap decided (Option A)
- [x] Wireframes for all routes at desktop + mobile
- [x] Data model + RLS approach
- [x] Data-access module contract
- [x] ADRs for custom calendar, online-only layer, Next.js usage, DnD
- [x] **Stakeholder approval** — approved; design validated via `prototype/` ballpark UI and shipped in v1.0 (2026-09-06)

# Project Structure

Where code lives, and where to make a change. For _what the app does_ see
[`SPEC.md`](SPEC.md); for _why_ it's built this way see
[`ARCHITECTURE.md`](ARCHITECTURE.md); for _how things look_ see the root
[`DESIGN.md`](../DESIGN.md).

## The shape in one paragraph

`src/app/` holds **routes** — thin files that check auth and render one
screen. `src/components/<page>/` holds the **UI for one page**, entered through
a `<Page>Screen` component. `src/components/board`, `task`, and `app-shell`
are the **shared building blocks** every page uses. `src/lib/` holds
**everything that isn't UI**: data access, hooks, pure logic, formatting.
Dependencies only point downwards: `app → components → lib`, never back up.

```
src/
├── app/                      Routes (Next.js App Router). Keep these thin.
│   ├── (app)/                Signed-in pages; layout.tsx = auth guard + AppShell
│   │   ├── page.tsx          /           → <MatrixScreen />
│   │   ├── calendar/         /calendar   → <CalendarScreen />
│   │   ├── dashboard/        /dashboard  → <DashboardScreen />
│   │   └── notes/            /notes      → <NotesScreen />
│   ├── triage/               /triage     → <TriageScreen /> (full screen, no shell)
│   ├── review/               /review     → redirects to /dashboard (old v1.0 URL)
│   ├── login/ forgot-password/ reset-password/   → <LoginScreen /> etc. (signed out)
│   ├── auth/confirm/route.ts Email-link landing: code → session → /reset-password
│   ├── actions/auth.ts       Server actions (sign in/up/out, password reset)
│   ├── globals.css           Design tokens (CSS variables) + global styles
│   ├── manifest.ts           PWA manifest
│   └── layout.tsx            Fonts, <html>, providers
├── proxy.ts                  Refreshes the Supabase session on every request (Next 16's middleware)
│
├── components/
│   ├── app-shell/            Chrome around every signed-in page
│   │   ├── app-shell.tsx       layout: header, phone tab bar, global overlays
│   │   ├── app-header.tsx      navy header band: tabs, search, New task, Triage
│   │   ├── nav-items.ts        the page list (add a page here)
│   │   ├── supabase-notice.tsx "Supabase not configured / unreachable" strip (shell, triage, auth)
│   │   ├── brand-mark.tsx · live-clock.tsx · offline-overlay.tsx
│   ├── auth/                 Signed-out screens on one shared Entrance Board
│   │   ├── auth-board.tsx      <AuthBoard> (band · lede · form · footer), AuthField, AuthFeedback
│   │   └── login-screen.tsx · forgot-password-screen.tsx · reset-password-screen.tsx
│   ├── board/                Departure Board primitives used by every page
│   │   ├── board.tsx           <Board> (navy band + rows), <BoardBand>, BoardRows, BoardEmpty
│   │   ├── plate.tsx           <QuadrantPlate> (numeral on its signal color), <OutlinedPlate>, <Plate>
│   │   └── now-rule.tsx        the ink NOW mark (timetable line, dashboard divider)
│   ├── task/                 Task UI that opens from any page
│   │   ├── task-row.tsx        one task row: check · time · title · drag handle
│   │   ├── task-row-data.tsx   this week's blocks + check-offs, loaded once for all rows
│   │   ├── time-cell.tsx       the yellow slot / dashed --:-- cell
│   │   ├── check-cell.tsx      the 44px checkbox cell
│   │   ├── task-sheet.tsx      edit panel (slide-over)
│   │   ├── schedule-picker.tsx set start/end time (timeboxing)
│   │   └── markdown-view.tsx   sanitised markdown with clickable checklists
│   ├── matrix/               /  — inbox, four quadrant boards, routines
│   │   ├── matrix-screen.tsx   drag-and-drop context + drop rules
│   │   ├── matrix-layout.tsx   page layout (columns, order on phones)
│   │   ├── inbox-board.tsx · quadrant-board.tsx · routines-board.tsx
│   │   ├── quick-add.tsx       the "Add a task…" field
│   │   ├── board-index.tsx     sticky jump links on phones
│   │   ├── use-board-drop-target.ts  makes a board a drop target, lights it up
│   │   └── drag-collision.ts   which board/row a drag is over
│   ├── calendar/             /calendar
│   │   ├── calendar-screen.tsx toolbar, view switch, data loading
│   │   ├── week-strip.tsx      seven day boards (Week view)
│   │   ├── now-band.tsx        NOW · NEXT · due today band
│   │   ├── timetable.tsx       the hour grid with blocks and the NOW line
│   │   └── month-grid.tsx      Month view
│   ├── dashboard/            /dashboard
│   │   ├── dashboard-screen.tsx data loading + layout
│   │   ├── deadline-rail.tsx   Due & overdue
│   │   ├── today-board.tsx     Today at a glance (timeboxes + routines)
│   │   └── export-row.tsx      Export & backup
│   ├── notes/                /notes
│   │   ├── notes-screen.tsx    which note is open (?note=), empty state
│   │   ├── note-editor.tsx     band + title/body fields + autosave
│   │   └── note-switcher.tsx   the note list popover
│   ├── triage/triage-screen.tsx   /triage sorting desk
│   ├── command-palette/      Ctrl K / ⌘K palette + its shortcut hint
│   └── ui/                   shadcn/ui primitives (generated; keep edits minimal)
│
└── lib/                      No page UI here
    ├── data/                 The ONLY code that talks to Supabase
    ├── hooks/                TanStack Query hooks over lib/data + small React hooks
    ├── supabase/             Client/server Supabase setup
    ├── auth/                 resolveAuth() for route guards
    ├── store/ui.ts           Zustand UI state (open sheet, calendar view, palette)
    ├── quadrants.ts          Quadrant names, hints, and per-quadrant classes
    ├── format.ts             Deadlines, estimates, durations as text
    ├── calendar.ts           Blocks (expand, lanes, geometry) and deadlines (isDueOn, isOverdue)
    ├── routines.ts · triage.ts · ordering.ts · markdown.ts · export.ts
    └── dnd/                  Keyboard movement for drag-and-drop
```

## Where do I change…

| I want to…                                | Go to                                                                                                  |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Add a page                                | `src/app/(app)/<name>/page.tsx` + `components/<name>/<name>-screen.tsx`, then `app-shell/nav-items.ts` |
| Change a color, font, radius              | `src/app/globals.css` (tokens) — and record it in `DESIGN.md`                                          |
| Change a quadrant's name, hint, or colors | `src/lib/quadrants.ts` (+ the `--qN` / `--color-qN-wash` tokens in `globals.css`)                      |
| Change how a task row looks               | `components/task/task-row.tsx` (time cell: `time-cell.tsx`)                                            |
| Change the task edit panel                | `components/task/task-sheet.tsx`                                                                       |
| Change how scheduling works               | `components/task/schedule-picker.tsx` + `lib/hooks/use-blocks.ts`                                      |
| Change drag-and-drop rules                | `components/matrix/matrix-screen.tsx` (drop), `drag-collision.ts` (targeting), `lib/dnd/` (keyboard)   |
| Change date/duration wording              | `src/lib/format.ts`                                                                                    |
| Add a field to tasks/notes                | `supabase/migrations/` → `lib/data/types.ts` → `lib/data/<table>.ts` → hooks → UI                      |
| Add a palette action                      | `components/command-palette/command-palette.tsx`                                                       |
| Change the header or phone tab bar        | `components/app-shell/`                                                                                |

## Conventions

- **Files are kebab-case**, one main component per file, named after it
  (`deadline-rail.tsx` → `DeadlineRail`).
- **`<Page>Screen`** is the client UI for a route; the route file only guards
  and renders it. Sub-parts of one page stay in that page's folder.
- **Shared means used by two or more pages** — then it moves to `board/`,
  `task/`, `app-shell/`, or `lib/`.
- **`lib/` never imports from `components/`.** Pure logic in `lib/` gets a
  `*.test.ts` next to it.
- **Only `lib/data/` talks to Supabase.** UI reads through `lib/hooks/`.
- **Styling:** Tailwind classes with the design tokens (`bg-band`,
  `text-signal`, `bg-q1`…). The rules for when to use which color are in
  `DESIGN.md` — e.g. signal yellow only means committed time.
- **`components/ui/`** is generated by the shadcn CLI. Prefer restyling
  through tokens or a wrapper; if a primitive must change (e.g. the default
  `Button` variant uses the `primary` token), keep the edit small and note
  it in a comment. `button.tsx` carries the design-system variants
  (`signal`, `band-outline`, `band-ghost`; sizes `band`, `band-icon`).

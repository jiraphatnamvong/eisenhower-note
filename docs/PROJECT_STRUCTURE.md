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
│   │   ├── matrix/           /matrix     → <MatrixScreen />
│   │   ├── calendar/         /calendar   → <CalendarScreen />
│   │   ├── dashboard/        /dashboard  → <DashboardScreen />
│   │   └── notes/            /notes, /notes/[id] → <NotesScreen /> (in notes/layout.tsx; the pages render nothing)
│   ├── page.tsx              /           → <HomeScreen /> (the homepage, static, the same for everyone)
│   ├── triage/               /triage     → <TriageScreen /> (full screen, no shell)
│   ├── login/ signup/ forgot-password/ reset-password/   → <LoginScreen /> etc. (signed out)
│   ├── demo/                 /demo → <DemoLaunch /> (starts the guest demo on arrival)
│   ├── auth/confirm/route.ts Email-link landing: code → session → /reset-password
│   ├── api/keep-alive/route.ts   Daily Vercel cron: one query so Supabase isn't paused, then old guests deleted
│   ├── actions/auth.ts       Server actions (sign in/up/out, guest demo, password reset)
│   ├── globals.css           Design tokens (CSS variables) + global styles
│   ├── manifest.ts           PWA manifest
│   ├── icon.svg · apple-icon.png · favicon.ico   app icons (scripts/generate-icons.mjs)
│   ├── opengraph-image.png · twitter-image.png   link-preview image (+ .alt.txt), same script
│   ├── robots.ts · sitemap.ts   search engines: the homepage and sign-in pages are crawlable; the sitemap lists only the homepage
│   ├── providers.tsx         TanStack Query, theme and toast providers
│   └── layout.tsx            Fonts, <html>, providers
├── proxy.ts                  Refreshes the Supabase session on every request but "/" (Next 16's middleware); no routing
│
├── components/
│   ├── app-shell/            Chrome around every signed-in page
│   │   ├── app-shell.tsx       layout: header, phone tab bar, global overlays
│   │   ├── app-header.tsx      navy header band: tabs, search, New task, Triage
│   │   ├── nav-items.ts        the page list (add a page here)
│   │   ├── supabase-notice.tsx "Supabase not configured / unreachable" strip (shell, triage, auth)
│   │   ├── demo-strip.tsx      "Guest demo" strip: Create an account · Leave demo (guests only)
│   │   ├── brand-mark.tsx · live-clock.tsx · offline-overlay.tsx
│   ├── auth/                 Signed-out screens on one shared Entrance Board
│   │   ├── auth-board.tsx      <AuthBoard> (band · lede · form · aside · footer), AuthField, AuthFeedback
│   │   ├── demo-button.tsx     "Try the demo" (homepage + sign-in page) + useStartDemo()
│   │   ├── demo-launch.tsx     /demo: opens the demo on arrival, Try again on failure
│   │   └── login-screen.tsx · forgot-password-screen.tsx · reset-password-screen.tsx
│   ├── home/                 The public homepage
│   │   ├── home-screen.tsx     sections: offer + Today board, quadrants, screenshots, features, close
│   │   ├── home-account-link.tsx  header: "Sign in", or "Open workspace" when the browser holds a session
│   │   └── today-board.tsx     sample "Today" board; press --:-- to give the last task a time
│   ├── board/                Departure Board primitives used by every page
│   │   ├── board.tsx           <Board> (navy band + rows), <BoardBand>, BoardRows, BoardEmpty
│   │   ├── plate.tsx           <QuadrantPlate> (numeral on its signal color), <OutlinedPlate>, <Plate>
│   │   └── now-rule.tsx        the ink NOW mark (timetable line, dashboard divider)
│   ├── task/                 Task UI that opens from any page
│   │   ├── task-row.tsx        one task row: check · time · title · drag handle
│   │   ├── task-row-data.tsx   upcoming blocks (from this Monday on) + this week's check-offs, loaded once for all rows
│   │   ├── time-cell.tsx       the yellow slot / dashed --:-- cell
│   │   ├── check-cell.tsx      the 44px checkbox cell
│   │   ├── task-sheet.tsx      edit panel (slide-over)
│   │   ├── schedule-picker.tsx set start/end time (timeboxing)
│   │   └── markdown-view.tsx   sanitised markdown with clickable checklists
│   ├── matrix/               /  — inbox, four quadrant boards, routines
│   │   ├── matrix-screen.tsx   drag-and-drop context, drop rules, cross-board preview
│   │   ├── drag-preview.ts     where a card dragged into another board is drawn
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
│   │   ├── notes-screen.tsx    which note is open (/notes/<id>), empty state
│   │   ├── note-editor.tsx     band + title/body fields + autosave
│   │   └── note-switcher.tsx   the note list popover
│   ├── triage/triage-screen.tsx   /triage sorting desk
│   ├── command-palette/      Ctrl K / ⌘K palette + its shortcut hint
│   └── ui/                   shadcn/ui primitives (generated; keep edits minimal)
│
└── lib/                      No page UI here
    ├── data/                 The only code that reads and writes app data
    ├── hooks/                TanStack Query hooks over lib/data + small React hooks
    │                         (use-realtime-sync.ts: live sync, mounted in the app shell)
    ├── supabase/             Client/server Supabase setup (+ anon.ts: no-session client for the cron)
    ├── cron.ts               Checks the cron request's CRON_SECRET
    ├── demo.ts               The guest demo's sample workspace (a backup for import_backup)
    ├── auth/                 resolveAuth() for route guards; session-state.ts: signed in / out / unknown
    ├── routes.ts             Addresses several files link to (/, /matrix, /signup, /notes/<id>)
    ├── store/ui.ts           Zustand UI state (open sheet, calendar view, palette)
    ├── site.ts               The site's address, name, search title and description (metadata, JSON-LD, robots, sitemap)
    ├── quadrants.ts          Quadrant names, hints, and per-quadrant classes
    ├── format.ts             Deadlines, estimates, durations as text
    ├── calendar.ts           Blocks (expand, lanes, geometry) and deadlines (isDueOn, isOverdue)
    ├── series.ts             Ending and resuming repeating slots (Remove future blocks, Resume)
    ├── ordering.ts           Drag order (fractional positions) and the drag preview
    ├── routines.ts · triage.ts · markdown.ts · export.ts · utils.ts (cn)
    └── dnd/                  Keyboard movement for drag-and-drop
```

Outside `src/`:

```
supabase/
├── migrations/               0001…0007, the database's source of truth (applied in order)
└── tests/                    Every migration run on in-process PGlite: constraints, triggers, RLS
scripts/
├── migrate.mjs               npm run db:migrate:dev / :prod
├── migration-probes.mts      "is this migration already in the database?" checks
└── generate-icons.mjs        App icons from the brand mark
e2e/                          Playwright suite (fixtures.ts: accounts, sign-in, wipe)
docs/                         SPEC, ARCHITECTURE, this file, RELEASING, HISTORY, database/, …
public/                       Service worker (installability) and the PWA icons
prototype/                    Pre-implementation mockups from v1.0 (not maintained)
.env.example                  Dev and production settings, explained
vercel.json                   Vercel Cron schedule (daily /api/keep-alive)
```

## Where do I change…

| I want to…                                | Go to                                                                                                                                              |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Change the public homepage                | `components/home/` (screenshots come from `docs/screenshots/`, so re-shooting them updates the page)                                               |
| Add a page                                | `src/app/(app)/<name>/page.tsx` + `components/<name>/<name>-screen.tsx`, then `app-shell/nav-items.ts` (URL rules: `docs/SPEC.md` §12)             |
| Move or rename a URL                      | `lib/routes.ts`, a permanent redirect in `next.config.ts` (or the page, if a query decides it), `robots.ts`, `docs/SPEC.md` §12                    |
| Change a color, font, radius              | `src/app/globals.css` (tokens) — and record it in `DESIGN.md`                                                                                      |
| Change a quadrant's name, hint, or colors | `src/lib/quadrants.ts` (+ the `--qN` / `--color-qN-wash` tokens in `globals.css`)                                                                  |
| Change how a task row looks               | `components/task/task-row.tsx` (time cell: `time-cell.tsx`)                                                                                        |
| Change the task edit panel                | `components/task/task-sheet.tsx`                                                                                                                   |
| Change how scheduling works               | `components/task/schedule-picker.tsx` + `lib/hooks/use-blocks.ts`                                                                                  |
| Change drag-and-drop rules                | `components/matrix/matrix-screen.tsx` (drop, preview), `drag-collision.ts` (targeting), `lib/dnd/` (keyboard)                                      |
| Change date/duration wording              | `src/lib/format.ts`                                                                                                                                |
| Add a field to tasks/notes                | new `supabase/migrations/000N_….sql` + a test in `supabase/tests/` → `npm run db:reset` → `lib/data/types.ts` → `lib/data/<table>.ts` → hooks → UI |
| Change how repeating slots end or resume  | `src/lib/series.ts` (+ the end-series trigger: function in 0005, trigger as recreated in 0006)                                                     |
| Change live sync                          | `src/lib/hooks/use-realtime-sync.ts`                                                                                                               |
| Change the app icons or share image       | `scripts/generate-icons.mjs` (then run it)                                                                                                         |
| Change the site's name, description, URL  | `src/lib/site.ts` (used by `app/layout.tsx`, `robots.ts`, `sitemap.ts`)                                                                            |
| Release a version                         | `docs/RELEASING.md`                                                                                                                                |
| Add a palette action                      | `components/command-palette/command-palette.tsx`                                                                                                   |
| Change the header or phone tab bar        | `components/app-shell/`                                                                                                                            |

## Conventions

- **Files are kebab-case**, one main component per file, named after it
  (`deadline-rail.tsx` → `DeadlineRail`).
- **`<Page>Screen`** is the client UI for a route; the route file only guards
  and renders it. Sub-parts of one page stay in that page's folder.
- **Shared means used by two or more pages** — then it moves to `board/`,
  `task/`, `app-shell/`, or `lib/`.
- **`lib/` never imports from `components/`.** Pure logic in `lib/` gets a
  `*.test.ts` next to it.
- **Only `lib/data/` reads and writes app data.** UI reads through
  `lib/hooks/`. The two other places that talk to Supabase are sign-in
  (`lib/auth/`, `app/actions/auth.ts`, `lib/supabase/`) and live sync
  (`lib/hooks/use-realtime-sync.ts`).
- **Styling:** Tailwind classes with the design tokens (`bg-band`,
  `text-signal`, `bg-q1`…). The rules for when to use which color are in
  `DESIGN.md` — e.g. signal yellow only means committed time.
- **`components/ui/`** is generated by the shadcn CLI. Prefer restyling
  through tokens or a wrapper; if a primitive must change (e.g. the default
  `Button` variant uses the `primary` token), keep the edit small and note
  it in a comment. `button.tsx` carries the design-system variants
  (`signal`, `band-outline`, `band-ghost`; sizes `band`, `band-icon`).

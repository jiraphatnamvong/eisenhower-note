# Architecture

How the app is put together, and why. For what it does see
[`SPEC.md`](SPEC.md); for where each file lives see
[`PROJECT_STRUCTURE.md`](PROJECT_STRUCTURE.md); for the tables see
[`database/DATABASE.md`](database/DATABASE.md); for the look see the root
[`DESIGN.md`](../DESIGN.md).

---

## 1. The shape

```
┌──────────────────────────── Browser ────────────────────────────┐
│  Next.js 16 App Router, hosted on Vercel                        │
│                                                                 │
│  Server side (small): route guard, auth server actions,         │
│  session refresh (src/proxy.ts), /auth/confirm                  │
│  daily keep-alive cron (/api/keep-alive, vercel.json)           │
│                                                                 │
│  Client side (everything else): one <Page>Screen per route      │
│     ├── Zustand         UI state: open sheet, picker, view      │
│     ├── TanStack Query  server data: cache + optimistic writes  │
│     └── src/lib/data/   the only code that reads/writes data    │
└────────────────────────────────┬────────────────────────────────┘
                                 │ supabase-js (HTTPS + websocket)
                                 ▼
                 ┌───────────────────────────────┐
                 │ Supabase                      │
                 │  Auth      email + password   │
                 │  Postgres  tables + RLS       │
                 │  Realtime  row change events  │
                 └───────────────────────────────┘
```

Stack: Next.js 16 · React 19 · TypeScript (strict) · Tailwind CSS v4 +
shadcn/ui · dnd-kit · date-fns · TanStack Query · Zustand · Supabase ·
marked + DOMPurify (task notes) · Vitest · Playwright.

---

## 2. Rules the code follows

1. **Supabase is the whole backend.** There are no API routes for app data.
   The browser talks to Postgres through supabase-js, and Row Level Security
   in the database decides what each account may read and write.
2. **One door to the data.** Only `src/lib/data/` reads and writes app data;
   the other Supabase calls are sign-in and the live-sync subscription.
   Components read and write through the TanStack Query hooks in
   `src/lib/hooks/`. This is also where offline support would go one day.
3. **Online only.** The server is the source of truth; nothing is stored
   locally. That rules out sync conflicts, at the cost of needing a
   connection.
4. **Logic lives in plain functions.** Rules like "which occurrences does
   this series have", "what's in the triage queue", "where does a dropped
   row go" are pure functions in `src/lib/` (`calendar.ts`, `triage.ts`,
   `ordering.ts`, `routines.ts`, `export.ts`) with unit tests beside them.
   Components call them and never re-implement them.
5. **Dependencies point one way:** `app → components → lib`. `lib/` never
   imports from `components/`.

---

## 3. Routes

| Route                                 | Screen                                    | Access    |
| ------------------------------------- | ----------------------------------------- | --------- |
| `/`                                   | Homepage, the same for everyone (static)  | public    |
| `/matrix`                             | Matrix: inbox, quadrants, routines        | signed in |
| `/notes`, `/notes/[id]`               | Notes (screen in `notes/layout.tsx`)      | signed in |
| `/calendar`                           | Calendar: day / week / month              | signed in |
| `/dashboard`                          | Dashboard                                 | signed in |
| `/triage`                             | Full-screen triage, without the app shell | signed in |
| `/login`, `/signup`                   | Sign in / Create your account             | public    |
| `/demo`                               | Shareable link: starts the guest demo     | public    |
| `/forgot-password`, `/reset-password` | Password recovery                         | public    |
| `/auth/confirm`                       | Email-link landing (route handler)        | public    |
| `/api/keep-alive`                     | Daily cron: ping + old guests deleted     | cron only |

Addresses shared by several files are in `lib/routes.ts`. Old addresses
redirect permanently (308): `/welcome` → `/` and `/review` → `/dashboard` in
`next.config.ts`; `/login?mode=sign-up` → `/signup` and `/notes?note=<id>` →
`/notes/<id>` in those pages, because a config redirect would carry the old
query along. The full list and the rules: `docs/SPEC.md` §12.

Signed-in pages share an **app shell** (`components/app-shell/`): header tabs
on desktop, a bottom tab bar on phones, and four overlays mounted once and
usable from any page (task sheet, schedule picker, command palette, offline
notice). Zustand holds which overlay is open. `/triage` has no shell, so none
of those overlays exist there.

---

## 4. Data

Four tables in Supabase Postgres, all private per account:

```
auth.users ─┬─< tasks ─┬─< scheduled_blocks    a task's time slots; one row per series
            │          └─< task_completions    routine check-offs, one per day
            └─< notes                          standalone notes
```

- **Repeating slots aren't expanded in the database.** One row stands for the
  whole series; the browser computes occurrences (`lib/calendar.ts`,
  `expandBlocks`). That's why the calendar fetches "slots starting in this
  range, plus every series".
- **A routine is a task that repeats** (`repeats` is daily or weekly). When a
  task becomes done, a trigger records the end of its series
  (`scheduled_blocks.repeat_until`).
- **The app never sends `user_id`.** Each table's `user_id` defaults to
  `auth.uid()`, the signed-in account, and RLS rejects anything else.
- **Schema changes** go in a new numbered file in `supabase/migrations/` (the
  source of truth), then `lib/data/types.ts`, then the matching
  `lib/data/<table>.ts`, then `docs/database/`.
- **Database tests:** `supabase/tests/` runs every migration on PGlite
  (Postgres in-process, no Docker) behind a small stand-in for Supabase's
  `auth` schema, so constraints, triggers and RLS are tested with
  `npm run test`. Migrations reach the local Supabase with
  `npm run db:reset` and production with `npm run db:migrate:prod`
  (owner only; `RELEASING.md`). Rules that must hold for every client live in
  the database: a trigger ends a task's repeating slots when it becomes done,
  and `import_backup()` restores a backup in one transaction.

### The data module

| File             | Does                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `tasks.ts`       | list · list all · create · update · delete · search                                                                     |
| `blocks.ts`      | list for a date range · list a task's slots · list all · schedule · unlink · set recurrence                             |
| `completions.ts` | list for a date range · list all · tick · untick                                                                        |
| `notes.ts`       | list · create · update · delete · search                                                                                |
| `export.ts`      | export JSON / Markdown / ICS · import JSON via the `import_backup` database function (format builders: `lib/export.ts`) |
| `health.ts`      | ping the database (one cheap query) for the keep-alive cron                                                             |
| `demo.ts`        | load the guest demo's sample workspace (via `import_backup`; builder: `lib/demo.ts`) · delete guests past 7 days        |

Every function takes an optional Supabase client, so tests can pass a fake
one, and throws on error.

**Keep-alive.** Supabase's Free plan pauses a project after about a week
with no database activity. Vercel Cron (`vercel.json`) calls
`/api/keep-alive` once a day at 03:00 UTC (on the Hobby plan, any time in
that hour). The route answers only `Authorization: Bearer $CRON_SECRET` and
runs `pingDatabase()` as `anon`, which reads no rows under RLS but still
counts as activity. It then calls `purge_stale_guests()` (below); a failure
there is logged but doesn't fail the run. Crons run only on the production
deployment; Vercel doesn't retry a failed run, and failures show in the
project's Logs.

**Guest demo.** "Try the demo" (homepage and `/login`, one shared
`components/auth/demo-button.tsx`) calls the `startDemo` server action. A
visitor who is already signed in is sent to `/matrix` instead. Otherwise `signInAnonymously()` makes an anonymous Supabase user (a real
`authenticated` session whose JWT says `is_anonymous`), and the sample
workspace from `lib/demo.ts` is loaded with `import_backup`, at the
visitor's local date and UTC offset (sent from the browser; anything odd
falls back to UTC). RLS needs no change: a guest is just another user.
`resolveAuth()` reports `isGuest`, which the app shell turns into the demo
strip. Its two exits are the `leaveDemo` action: sign out, then the
homepage or `/signup` (only those two; anything else falls
back to the homepage). Guests are deleted by `purge_stale_guests()` (migration 0007), a
`security definer` function that removes anonymous users older than 7 days,
1,000 a call; their rows go with them through the `on delete cascade` keys.
It's granted to `anon` so the cron can call it with the public key: anyone
can, but it takes no arguments and does only what the cron would. Abuse is
limited by Supabase's 30 anonymous sign-ins an hour per IP; a CAPTCHA
(Turnstile) is the next step if that's ever not enough.

### Caching, writes and sync

- **Query keys:** `["tasks"]`, `["blocks", …]`, `["completions", …]`,
  `["notes"]` (`lib/hooks/`). Data counts as fresh for 30 seconds and is
  re-fetched when the window regains focus after that.
- **Writes are optimistic:** the cache changes first, rolls back if the
  request fails, and is re-fetched when it settles.
- **Live sync:** `useRealtimeSync` listens for row changes on tasks, blocks,
  check-offs and notes and invalidates the matching keys, so another
  device's change shows within a second or two. It's mounted once in the app
  shell, and on `/triage` (which has no shell). Realtime applies RLS with the
  token a channel joins with, so the hook loads the session and hands its
  token to Realtime **before** subscribing; each mount uses its own channel
  topic.

---

## 5. Auth

1. `src/proxy.ts` runs on every request except `/` and refreshes the
   Supabase session cookie. (Next 16 renamed `middleware.ts` to `proxy.ts`.)
   It decides no routing; the homepage skips it so it can be served static
   (its header asks the browser whether a session exists). A session
   Supabase rejects is cleared here.
2. Both read the session through `lib/auth/session-state.ts`, which sorts a
   `getUser()` result into signed in / signed out / unknown. A 4xx
   `AuthApiError` (expired or revoked refresh token, deleted user) counts as
   signed out; only a network failure, a 5xx or a 429 is unknown.
3. The signed-in layout calls `resolveAuth()`: signed in → render the shell;
   signed out → redirect to `/login`; Supabase not configured or unreachable
   → render the shell with a notice instead of crashing.
4. Sign in, sign up, sign out and password reset are server actions
   (`src/app/actions/auth.ts`).
5. Password-reset emails link to `/auth/confirm`, which swaps the one-time
   code for a session and sends you to `/reset-password`.

---

## 6. Design choices worth knowing

| Choice                                     | Why                                                                                                                                                                                                                                                                                           |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Own calendar views**, not a library      | shadcn's calendar is only a date picker, and FullCalendar fights the design system. All date maths is in `lib/calendar.ts`; the views only draw.                                                                                                                                              |
| **Next.js, used mostly client-side**       | Chosen for familiarity. The app is behind sign-in, so server rendering adds little; server code is limited to auth.                                                                                                                                                                           |
| **dnd-kit, Matrix only**                   | Mouse, touch (long-press) and keyboard sensors in one library. Dragging exists only on the Matrix; scheduling uses the picker. Each board is its own sortable list; while a card is dragged into another board, a _drag preview_ draws it there (`lib/ordering.ts`) so that board makes room. |
| **Fractional `position` for order**        | A dropped row gets the midpoint of its neighbours, so a reorder writes one row (`lib/ordering.ts`).                                                                                                                                                                                           |
| **Deadlines are dates, slots are moments** | A deadline has no time or zone (`date`); a slot is an exact moment (`timestamptz`). Dates are built in local time, never with `toISOString()`.                                                                                                                                                |

This is Next.js 16, which differs from older versions: read
`node_modules/next/dist/docs/` before writing framework code (see `AGENTS.md`).

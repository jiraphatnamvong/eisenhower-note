# Overhaul Plan

**Written:** 2026-09-28 · **Status:** in progress on branch `feat/phase1-trust`: steps 0–5 housekeeping done and verified on the dev project; **the v1.2 release (step 5 checklist) waits for the owner**

What we're changing, in what order, and why. The starting point is
[`SPEC.md`](SPEC.md) (what the app does today); "problem N" refers to its
[Known problems](SPEC.md#12-known-problems). When a step ships, update
`SPEC.md` to describe the new behaviour and tick the step off here.

## Goal

A planner is only useful if you trust what it shows and it's quick to turn a
priority into time on the calendar. So, in order:

1. **Trust:** nothing shown is wrong, nothing is lost by accident.
2. **Simplicity:** fewer states and columns, each with one meaning.
3. **Feedback:** see each week whether time is going to what matters (Q2).
4. **Direct scheduling:** book and adjust time right on the calendar.

---

## Priorities

Ordered by _risk removed per unit of work_. Each row is one PR and leaves the
app shippable. Size is relative: **S** ≈ an afternoon, **M** ≈ a day or two,
**L** ≈ several days.

| #   | Step                                         | Fixes                   | Size   | Why this position                                                                                              |
| --- | -------------------------------------------- | ----------------------- | ------ | -------------------------------------------------------------------------------------------------------------- |
| 0   | Safety net: dev database + migration tests   | —                       | S      | Today every e2e run and every migration test would hit **production**. Nothing else is safe until this exists. |
| 1   | Migration 0005 (additive)                    | groundwork              | M      | Adds series end dates, ownership checks, tidy access rules. Works with the current app, so it can ship alone.  |
| 2   | Series end dates + remove Archive            | problems 1, 2, 3        | M      | The bugs that show wrong history or lose tasks. Highest user impact.                                           |
| 3   | Simpler model + safe import (migration 0006) | problems 4, 8           | M      | Removes `type`, tags and `archived` once no code uses them; import can no longer overwrite.                    |
| 4   | Small fixes                                  | problems 5, 6, 7, 9, 10 | S each | Independent, low risk; can be picked off in any order.                                                         |
| 5   | Housekeeping + docs; release **v1.2**        | —                       | S      | Removes retired comment tags; `SPEC.md` loses its known-problems list.                                         |
| 6   | Phase 3: weekly focus line                   | —                       | S      | Small, no schema change, restores the matrix's feedback loop. A cheap win before the big one.                  |
| 7   | Phase 2a: schedule from the calendar         | —                       | M      | Click an empty time; "Needs a time" list. Biggest daily-use gain for the effort.                               |
| 8   | Phase 2b: move / resize slots, with undo     | —                       | L      | Most complex (pointer + touch + keyboard). Needs `blocks.updated_at` from step 1.                              |

Steps 0–5 are **Phase 1** (trust and a simpler model). Phase 3 comes before
Phase 2 because it's small and independent, and Phase 2 is the largest piece.

---

## Phase 1 — Trust and a simpler model

> **Deploy rule for this branch.** From step 2 on, the code expects
> migration 0005 (`repeat_until` on blocks). Without it, series of done tasks
> would never end. So `feat/phase1-trust` must not reach production (merge to
> `main`, if Vercel deploys `main`) until 0005 has been applied to the
> production database, and 0006 follows straight after the step-3 deploy.

### Step 0 — Safety net (S) · ✅ tests + dev project (`tkjrroiikhdrueftkrqu`, `npm run db:migrate:dev`)

- **A separate dev Supabase project.** `.env.local` points at production, so
  local e2e runs create and wipe test accounts there. Create a second free
  project, `eisenhower-note-dev`; run migrations 0001–0004 on it (with
  **Confirm email** off); point `.env.local` at it. Production only receives
  a migration when a step ships. _(Your action: create the project and paste
  its URL and key into `.env.local`. The Supabase CLI and Docker aren't
  available in this WSL setup, so a hosted dev project is the simplest
  route.)_
- **Migration tests in Vitest.** Run `supabase/migrations/*.sql` in order on
  [PGlite](https://pglite.dev) (Postgres in-process, no Docker) with the auth
  stub from `database/DATABASE.md` §15, then assert constraints, triggers and
  RLS. New folder `supabase/tests/`, added to the Vitest `include`. Every
  later migration lands with its tests.

### Step 1 — Migration `0005_series_end_and_integrity.sql` (M) · ✅ applied to dev, not to production

Additive only: the running v1.1 app keeps working after it is applied.

| Change                                                                                                                                                                                    | Purpose                                             |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `scheduled_blocks.repeat_until timestamptz` (null = forever)                                                                                                                              | Series end date                                     |
| Trigger on `tasks`: when `status` becomes `done`, set `repeat_until = now()` on the task's series that don't have one                                                                     | One rule, in one place, for every client and import |
| Backfill: series of done/archived tasks get `repeat_until = tasks.updated_at`                                                                                                             | Best guess for old data                             |
| Archived tasks → `done` (the `archived` value stays in the enum until 0006)                                                                                                               | Nothing lost; they become findable                  |
| `unique (id, user_id)` on tasks; `(task_id, user_id)` foreign keys from blocks and check-offs. The migration first checks for mismatched rows and stops with a clear message if any exist | Ownership checked across tables                     |
| One `for all` policy per table using `(select auth.uid())`, replacing four each                                                                                                           | Simpler, faster RLS                                 |
| Index `scheduled_blocks (task_id)`                                                                                                                                                        | Sheet list + cascades                               |
| `scheduled_blocks.updated_at` + trigger                                                                                                                                                   | Needed by step 8                                    |

**Tests (PGlite):** marking done ends only open series; reopening doesn't
clear `repeat_until`; a block can't reference another account's task; the
policies still isolate two users; the backfill values.

**Moved to 0006:** the check "only a series can have `repeat_until`". The
v1.1 app's Remove future blocks turns an ended series into a one-off, which
that check would reject, so it waits until the step-2 code has shipped.

### Step 2 — Series end dates and Archive removal in the app (M) · ✅ e2e passed on dev

Needs step 1 applied. Fixes problems 1–3.

| Area                                                       | Change                                                                                                                                               |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/data/types.ts`                                        | `Block.repeat_until`, `Block.updated_at`; drop `"archived"` from `TaskStatus`                                                                        |
| `lib/calendar.ts`                                          | `expandBlocks` stops at `repeat_until`; the `updated_at` guess and the `tasksById` argument go; `blockDisplayState` loses "archived"                 |
| `task/task-sheet.tsx`                                      | Archive button removed. Routines get **End routine** (same "End this routine?" confirm) → status done. Confetti moves to **Delete** of a Q4 task (C) |
| New `lib/series.ts` + hook                                 | `resumeFrom(block, now)`: a new series at the same time of day from today. **Reopen** offers "Resume repeating slots from today?" (decision A)       |
| `lib/hooks/use-future-blocks-toast.ts`                     | Only deletes future one-off slots and series that haven't started (the trigger has already ended started ones). No more `recurrence = 'none'`        |
| `calendar/month-grid.tsx`, `timetable.tsx`, `quadrants.ts` | Remove the archived/hollow style                                                                                                                     |
| `lib/data/tasks.ts`, `lib/export.ts`                       | Drop the `archived` filters and labels                                                                                                               |

**Tests:** unit tests for `expandBlocks` with `repeat_until`, `resumeFrom`,
and the toast's choice of slots. The e2e "archiving a routine asks for
confirmation" becomes "ending a routine asks for confirmation"; add e2e for
"mark done keeps past occurrences" and "reopen offers to resume".

### Step 3 — Simpler model and safe import (M) · ✅ 0006 applied to dev, e2e passed

**App first (works before and after 0006):**

- **Routine = repeats.** `isRoutine(task)` becomes `task.repeats !== "none"`.
  About 12 files compare `task.type` directly; they switch to `isRoutine`.
  The sheet's Task/Routine switch stays, but only sets `repeats`.
- **Tags removed:** `lib/data/tags.ts`, the `Tag` type, and tags in exports.
- **Export version 2:** no `type`, no tags; blocks carry `repeat_until`.
- **Import = restore what's missing** (decision B): `importJson` calls a
  Postgres function that runs in one transaction. It inserts rows whose `id`
  isn't there, skips the rest, and returns counts ("Added 12 tasks, skipped
  40 already here"). It accepts version 1 files (archived → done; `type` and
  tags ignored) and version 2. The Export & backup row gets a confirm that
  says this.

**Then migration `0006_simplify.sql`:**

- Drop `tasks.type` and its check constraint.
- Clear `repeat_until` on one-off blocks, then add the check "only a series
  can have `repeat_until`" (moved here from 0005).
- Recreate `task_status` as `open | in_progress | done`.
- Drop `tags` and `task_tags`; drop the two unused `tasks` indexes.
- Create `import_backup(payload jsonb)` (security invoker, so RLS applies).

**Tests:** PGlite tests for the import function (skips existing rows, rolls
back everything on error, maps version 1) and that 0006 applies cleanly to
data made by 0005. Unit tests for export version 2.

**Deploy order:** ship the step-3 code, then apply 0006 straight after. For a
few minutes import is unavailable; nothing else is affected.

### Step 4 — Small fixes (S each, any order) · ✅ all done

Found on the way: live sync had **never** delivered in the browser (the
realtime channel joined before the session loaded, so RLS hid every change);
fixed with problem 6. `snapToInterval` now rounds in local time, ready for
step 8.

| Problem | Fix                                                                                                                                           | Where                                              |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 5       | The time cell reads all slots from this week's Monday onward, not just this week                                                              | `task/task-row-data.tsx`, `lib/data/blocks.ts`     |
| 6       | Mount the realtime listener once in the app shell (and on `/triage`); also listen to `notes`                                                  | `app-shell/app-shell.tsx`, `use-tasks-realtime.ts` |
| 7       | ICS: `UNTIL` from `repeat_until`; local times with the user's IANA time zone (`TZID`); window from this week's Monday; correct on-screen text | `lib/export.ts`, `dashboard/export-row.tsx`        |
| 9       | If the suggested slot would cross midnight, suggest tomorrow at 09:00 instead                                                                 | `task/schedule-picker.tsx`                         |
| 10      | Manifest colours from the Departure Board tokens (`--band`, page background)                                                                  | `app/manifest.ts`                                  |
| —       | Dashboard's empty "Today at a glance" text breaks the `--:--` badge across two lines                                                          | `dashboard/today-board.tsx`                        |

Each lands with a unit test, or an e2e test where the change is visual.

### Step 5 — Housekeeping and release (S)

- ✅ Retired comment tags (`FR-*`, `D12`, `ADR-*`) replaced with plain
  explanations; applied migrations 0001–0004 keep theirs (history).
- ✅ `SPEC.md` current (no known problems).
- ✅ `database/DATABASE.md` and `database/schema.sql` brought up to 0006.
- ✅ Branch review: three real problems fixed (deploy-window data loss in
  0006, a realtime topic race, stale v1.1 tabs after 0006), plus five small
  ones. e2e 79 passed.
- ✅ `npm run db:migrate:prod`: the migration runner's production mode
  (typed confirmation, `--up-to`, records the migrations that were pasted in
  by hand instead of re-running them).
- Release, below. **Needs the owner at the keyboard**; nothing here is run
  unattended.

#### Releasing v1.2 (checklist)

1. **Back up.** On the live site: Dashboard → Export & backup → **JSON**.
   Keep the file.
2. **Connect.** Add `PROD_DATABASE_URL=` (production project → Connect →
   Session pooler, with the database password) to `.env.local`.
3. **Preview.** `npm run db:migrate:prod -- --list`. Expect 0001–0004 "applied
   by hand earlier: will be recorded", 0005 and 0006 "will run".
4. **Migration 0005.** `npm run db:migrate:prod -- --up-to 0005` (type the
   project reference when asked). Additive: the live v1.1 app keeps working.
5. **Deploy.** Merge `feat/phase1-trust` into `main` (Vercel deploys it).
   Check the live site loads and shows your tasks.
6. **Migration 0006**, straight after: `npm run db:migrate:prod`. Import is
   unavailable between steps 5 and 6. Then **reload every open tab and the
   installed app** on each device: a page still running v1.1 asks for
   "archived" tasks, which the database no longer accepts, until it reloads.
7. **Smoke test** on the live site: open a task, mark one done and reopen
   it, open the Calendar and Notes, export JSON.
8. **Tag.** `package.json` version 1.2.0, `git tag v1.2`, and add the
   release to `HISTORY.md`.

**If something goes wrong:** after step 4 or 5, the old app still works
with 0005, so reverting the deploy is enough. After step 6 the old app no
longer matches the database; fix forward, or restore from the backup in
step 1 (Import JSON only adds what's missing).

---

## Phase 3 — Weekly focus line (step 6, S)

One line on the Dashboard, plus a bar of hours per quadrant:

> **This week:** 38% of booked time on Q2 · last week 25%

- Booked time = this week's slot occurrences (Monday–Sunday) of tasks in
  Q1–Q4; routines and Inbox tasks don't count.
- A pure function `weeklyQuadrantMinutes(blocks, tasks, weekStart)` in
  `lib/`, with unit tests (series, done tasks, week edges, time zones).
- No database change.

---

## Phase 2 — Schedule directly on the calendar

The picker stays (explicit times are clear); the calendar gains direct
editing.

### Step 7 — Schedule from the calendar (M)

- **Click an empty time** in the Day/Week timetable → the picker opens with
  that date and time filled in and a task chooser: open Q1 and Q2 tasks with
  no upcoming slot first, then the rest.
- **"Needs a time"** list beside the timetable: open Q1/Q2 tasks with no
  upcoming slot, each with a schedule button.
- Keyboard: every empty hour cell is a button with an accessible name
  ("Schedule at Tue 09:00").

### Step 8 — Move and resize, with undo (L)

- **Drag a slot to move it; drag its bottom edge to resize** (15-minute
  snap). Touch: long-press, as on the Matrix. Keyboard: focus a slot, then
  arrow keys move it by 15 minutes and Shift+arrows resize it.
- Moving one occurrence of a series moves the whole series (no
  single-occurrence exceptions).
- **Undo** toast after every move, resize or removal (restores the previous
  row).
- New `updateBlock(id, { start_at, end_at })` in `lib/data/blocks.ts`.

**Tests (both steps):** e2e for create-from-calendar, move, resize and undo
at both viewports, with keyboard alternatives; unit tests for the snapping
and geometry maths.

---

## Not planned

Google sign-in, tags, syncing with external calendars, offline mode, task
templates, sharing. Each adds upkeep without improving daily use for a
single user. Revisit only when a real need shows up.

---

## Decisions (confirmed 2026-09-28)

| #   | Question                                                        | Decision                                                       |
| --- | --------------------------------------------------------------- | -------------------------------------------------------------- |
| A   | Reopening a done task whose series had ended                    | Keep the old series ended; offer to start a new one from today |
| B   | What import does with rows that already exist                   | Leave them alone ("restore what's missing"), never overwrite   |
| C   | Where Q4 "deleting is a win" confetti goes once Archive is gone | On **Delete** of a Q4 task                                     |

Smaller choices made in this plan (change them here if you disagree): after
23:00 the picker suggests tomorrow 09:00; move/resize snaps to 15 minutes; a
series moves as a whole.

# Overhaul Plan

**Written:** 2026-09-28 · **Status:** agreed, decisions confirmed, not started

What we're changing, in order, and why. The starting point is
[`SPEC.md`](SPEC.md) (what the app does today); "problem N" refers to its
[Known problems](SPEC.md#12-known-problems) list. When a phase ships, update
`SPEC.md` to describe the new behaviour and tick the phase off here.

## Goal

A planner is only useful if you trust what it shows and it's quick to turn a
priority into time on the calendar. So, in order:

1. **Trust:** nothing shown is wrong, nothing is lost by accident.
2. **Simplicity:** fewer states and columns, each with one meaning.
3. **Direct scheduling:** book and adjust time right on the calendar.
4. **Feedback:** see each week whether time is going to what matters (Q2).

Each phase is its own PR and leaves the app shippable.

---

## Phase 1 — Trust and a simpler model (one PR)

### 1.1 Remove Archive; "End routine" replaces it

Archive is buggy (problem 1) and does little that Done and Delete don't.

| Before                                  | After                                                                          |
| --------------------------------------- | ------------------------------------------------------------------------------ |
| Archive a task                          | **Delete** it, or mark it **Done**                                             |
| Archive a routine ("End this routine?") | **End routine** ("End this routine?"): sets it to done, keeps its tick history |
| Confetti when archiving a Q4 task       | Confetti when deleting a Q4 task                                               |
| Archived tasks: invisible, unrestorable | Done tasks: in search, **Reopen** works                                        |

Statuses become **open · in progress · done**. Existing archived tasks become
done, so nothing is lost and they become findable.

### 1.2 Store when a series ends

Add `scheduled_blocks.repeat_until` (empty = repeats forever).

- **Marking a task done** (or ending a routine) sets it to now on the task's
  series. The calendar stops at `repeat_until` and no longer looks at the
  task's last-changed time. Fixes problem 2.
- **Remove future blocks** sets `repeat_until` instead of turning the series
  into one slot, so the past stays visible. Fixes problem 3.
- **Reopen** keeps the old series ended and offers "Resume repeating slots
  from today?", which starts a new series at the same times. History stays
  honest (decision A below).
- Existing series of done/archived tasks get `repeat_until` = the task's
  current `updated_at`, the best guess available.

### 1.3 Database clean-up

- **Routine = a task that repeats.** Drop `tasks.type`. A task is a routine
  when `repeats` is daily or weekly. Fixes the first half of problem 8.
- **Drop tags.** Drop `tags` and `task_tags`; nothing uses them. The JSON
  export stops including them, and import ignores them in old files.
- **Ownership checked across tables.** Blocks and check-offs must belong to
  the same account as their task (a two-column foreign key). Fixes the rest of
  problem 8.
- **One access policy per table** instead of four identical ones, written the
  way Supabase recommends (`(select auth.uid())`).
- **Indexes that match real queries.** Add one on `scheduled_blocks.task_id`;
  drop the two `tasks` indexes nothing uses.
- **`updated_at` on blocks** (needed by phase 2's move/resize).

All of this ships as one migration, `supabase/migrations/0005_…sql`, tested
against a copy of the schema before it's applied.

### 1.4 Safe import

Import becomes **"restore what's missing"**: it adds rows that aren't in the
account and never overwrites existing ones. It runs as one database
transaction (a Postgres function), so it's all-or-nothing. A confirm dialog
says what will happen. Fixes problem 4 (decision B below).

### 1.5 Smaller fixes

| Fix                                                                                                       | Problem |
| --------------------------------------------------------------------------------------------------------- | ------- |
| The Matrix time cell finds a task's next slot whatever week it's in                                       | 5       |
| Live sync on every page: listen once in the app shell, and include notes                                  | 6       |
| Calendar file: series end at `repeat_until`; times in local time with a timezone; accurate on-screen text | 7       |
| Schedule picker after 23:00 suggests a slot that fits (tomorrow morning, or ending at 23:59)              | 9       |
| Installed-app theme colour from the current design                                                        | 10      |

### 1.6 Housekeeping

- About 50 source files carry comment tags such as `FR-M6`, `D12` or
  `ADR-002`. They pointed at the old requirements document, which has been
  retired. Replace them with plain explanations or `SPEC.md` section names.

- Comments that point at old doc sections (e.g. `docs/ARCHITECTURE.md §5`
  in `lib/data/types.ts` and `lib/data/export.ts`) are updated too. Applied
  migrations (`0001`–`0004`) keep their comments: they are history.

### Done when

- Unit tests cover: series ending at `repeat_until`; Remove future blocks
  keeping past occurrences; Reopen resuming from today; the time cell finding
  next week's slot; the picker default after 23:00; import adding only
  missing rows.
- The e2e test "archiving a routine asks for confirmation" becomes "ending a
  routine asks for confirmation"; the full e2e suite passes on a production
  build (`CI=1 npx playwright test`).
- `SPEC.md`, `database/DATABASE.md` and `database/schema.sql` describe the new
  model; problems 1–10 are removed from `SPEC.md`.

---

## Phase 2 — Schedule directly on the calendar

Today a slot can only be created from a Matrix row and can't be changed
afterwards. The picker stays (explicit times are clear); the calendar gains
direct editing.

- **Click an empty time** in the Day/Week timetable → the picker opens with
  that time filled in and a task chooser, listing unscheduled Q1 and Q2 tasks
  first.
- **Drag a slot to move it; drag its bottom edge to change its length**
  (snapping to 15 minutes). Keyboard: select a slot, then arrow keys. Moving
  one occurrence of a series moves the whole series (there are no
  single-occurrence exceptions).
- **Undo** toast after every move, resize or removal.
- **"Needs a time"** list beside the timetable: open Q1/Q2 tasks with no
  upcoming slot, each with a schedule button.

Done when: e2e covers create-from-calendar, move, resize and undo at both
viewports, with keyboard alternatives, and `SPEC.md` is updated.

---

## Phase 3 — Weekly focus signal

One line on the Dashboard, plus a small bar:

> **This week:** 38% of booked time on Q2 · last week 25%

- Booked time = this week's slot occurrences (Monday–Sunday) of tasks in
  Q1–Q4. Routines and Inbox tasks aren't counted.
- The bar shows hours per quadrant.
- No database change: everything comes from slots and quadrants.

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

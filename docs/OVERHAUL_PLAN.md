# Overhaul Plan

**Updated:** 2026-09-28 · **Status:** Phase 1 released as **v1.2**. Phase 2
is **postponed**; nothing is in progress.

The roadmap: what's done, what's waiting, and what we've decided not to do.
What the app does today is in [`SPEC.md`](SPEC.md); how a release goes out is
in [`RELEASING.md`](RELEASING.md); what happened when is in
[`HISTORY.md`](HISTORY.md).

## Goal

A planner is only useful if you trust what it shows and it's quick to turn a
priority into time on the calendar. So, in order:

1. **Trust:** nothing shown is wrong, nothing is lost by accident. ✅ v1.2
2. **Simplicity:** fewer states and columns, each with one meaning. ✅ v1.2
3. **Direct scheduling:** book and adjust time right on the calendar.
   Postponed (Phase 2).

---

## Phase 1 — Trust and a simpler model ✅ released as v1.2 (2026-09-28)

Fixed all ten known problems listed in `SPEC.md` §12. In short:

- Repeating slots stop at a stored end date when their task is done;
  **End routine** replaced Archive; Reopen offers to resume a series.
- A routine is simply a task that repeats; tags and the `archived` status
  are gone; ownership is checked across tables; one access policy per table.
- Import restores what's missing and never overwrites; live sync works on
  every page; the calendar file, the late-night picker and next week's slot
  on the Matrix are right; new icons.
- Behind the scenes: a dev Supabase project for tests, database tests on
  PGlite, a migration runner for dev and production.

Details of each step are in `HISTORY.md` (v1.2) and the commits of PR #3.

---

## Phase 2 — Schedule directly on the calendar ⏸ postponed

Postponed by the owner on 2026-09-28. The design below is kept so it can be
picked up as is. The picker stays (explicit times are clear); the calendar
gains direct editing.

### Step 1 — Schedule from the calendar (M)

- **Click an empty time** in the Day/Week timetable → the picker opens with
  that date and time filled in and a task chooser: open Q1 and Q2 tasks with
  no upcoming slot first, then the rest.
- **"Needs a time"** list beside the timetable: open Q1/Q2 tasks with no
  upcoming slot, each with a schedule button.
- Keyboard: every empty hour cell is a button with an accessible name
  ("Schedule at Tue 09:00").

### Step 2 — Move and resize, with undo (L)

- **Drag a slot to move it; drag its bottom edge to resize** (15-minute
  snap, using `snapToInterval` in `lib/calendar.ts`, which already rounds in
  local time). Touch: long-press, as on the Matrix. Keyboard: focus a slot,
  then arrow keys move it by 15 minutes and Shift+arrows resize it.
- Moving one occurrence of a series moves the whole series (no
  single-occurrence exceptions).
- **Undo** toast after every move, resize or removal (restores the previous
  row). `scheduled_blocks.updated_at` exists for this.
- New `updateBlock(id, { start_at, end_at })` in `lib/data/blocks.ts`.

**Tests (both steps):** e2e for create-from-calendar, move, resize and undo
at both viewports, with keyboard alternatives; unit tests for the snapping
and geometry maths. UI work goes through Impeccable (`CLAUDE.md`).

---

## Not planned

A weekly review or Q2 focus line (dropped 2026-09-28), Google sign-in, tags,
syncing with external calendars, offline mode, task templates, sharing. Each
adds upkeep without improving daily use for a single user. Revisit only when
a real need shows up.

---

## Decisions

| #   | Question                                                        | Decision                                                       | Date       |
| --- | --------------------------------------------------------------- | -------------------------------------------------------------- | ---------- |
| A   | Reopening a done task whose series had ended                    | Keep the old series ended; offer to start a new one from today | 2026-09-28 |
| B   | What import does with rows that already exist                   | Leave them alone ("restore what's missing"), never overwrite   | 2026-09-28 |
| C   | Where Q4 "deleting is a win" confetti goes once Archive is gone | On **Delete** of a Q4 task                                     | 2026-09-28 |
| D   | Weekly Q2 focus line (once "Phase 3")                           | Dropped                                                        | 2026-09-28 |
| E   | Phase 2 (schedule on the calendar)                              | Postponed                                                      | 2026-09-28 |

Smaller choices: when the suggested slot would run past midnight, the picker
suggests tomorrow 09:00; move/resize
will snap to 15 minutes; a series moves as a whole.

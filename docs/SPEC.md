# Eisenhower Note — What It Does

A description of the app **as it is today** (v1.1, checked against the code on
2026-09-28). It is the only description of behaviour: if the code changes
what a user can do, this file changes in the same commit.

- What we're going to change next → [`OVERHAUL_PLAN.md`](OVERHAUL_PLAN.md)
- How it's built → [`ARCHITECTURE.md`](ARCHITECTURE.md) · where the code is → [`PROJECT_STRUCTURE.md`](PROJECT_STRUCTURE.md)
- What's in the database → [`database/DATABASE.md`](database/DATABASE.md)

---

## At a glance

**It can:**

- Capture a task in one field and sort it into an Eisenhower quadrant, by
  drag-and-drop or a one-key triage screen.
- Keep routines (e.g. "Take medicine", daily or weekly) and tick them off per
  day.
- Give a task a time slot (a date, start and end, optionally repeating daily
  or weekly) and show it on a day / week / month calendar next to deadlines.
- Show what needs attention now: overdue and upcoming deadlines, today's
  slots, today's routines.
- Hold markdown notes with checklists on each task, plus standalone notes.
- Search tasks and notes from a command palette (Ctrl K / ⌘K).
- Export everything as JSON (re-importable), Markdown, or a calendar file
  (.ics).
- Sync between devices, work on phone and desktop, in light or dark theme,
  and install as an app.

**It can't:**

- Move or resize a slot on the calendar, or create one from the calendar.
- Undo anything.
- Tag tasks.
- Sign in with Google.
- Show a weekly review of where your time went.
- Work offline.
- Sync with Google/Apple/Outlook calendars (export only).
- Share anything with other people. Every account is private.

**It gets some things wrong:** see [Known problems](#12-known-problems).
The worst: archived tasks can never be seen or restored again, and the
calendar can show or hide past occurrences of a repeating slot incorrectly.

---

## 1. Words used here

| Word           | Meaning                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| **Task**       | Something to do once.                                                                                          |
| **Routine**    | Something to do repeatedly, daily or weekly, ticked off per day.                                               |
| **Inbox**      | Where new tasks land before they're sorted (quadrant 0).                                                       |
| **Quadrant**   | 1 **Do** (urgent + important) · 2 **Schedule** (important) · 3 **Delegate** (urgent) · 4 **Delete** (neither). |
| **Slot**       | A task booked into a time range. Stored as a _block_ (`scheduled_blocks`).                                     |
| **Series**     | A slot that repeats daily or weekly from its first date onward, with no end date.                              |
| **Occurrence** | One appearance of a slot on the calendar. A series has many; they're computed, not stored.                     |
| **Check-off**  | Ticking a routine for one day (`task_completions`).                                                            |
| **Note**       | A standalone page of text on the Notes page, not linked to any task.                                           |

---

## 2. Tasks

### Can

- **Add** a task from the **Add a task…** field on the Matrix page (or the
  palette's **New task**). Only a title is needed; it lands at the bottom of
  the Inbox as `open`.
- **Edit** it in the task sheet. It opens when you click a task on the
  Matrix, a deadline on the Dashboard, a search result, or one of the task's
  slots on the Calendar timetable or the Dashboard:

  | Field         | Options                                                                  |
  | ------------- | ------------------------------------------------------------------------ |
  | Title         | Required, can't be blank                                                 |
  | Type          | Task · Routine (a routine also needs **Repeats**: Daily · Weekly)        |
  | Quadrant      | Inbox · 1 · 2 · 3 · 4                                                    |
  | Deadline      | A calendar day, or none                                                  |
  | Est. duration | None · 30m · 1h · 2h · 3h                                                |
  | Notes         | Markdown with Edit / Preview; ticking a `- [ ]` checklist item saves now |
  | Scheduled     | The task's slots, each with ✕ to remove it                               |

  **Save** writes all fields at once and closes the sheet.

- **Change status**:

  | Status          | How you get there                                              | What happens                                                    |
  | --------------- | -------------------------------------------------------------- | --------------------------------------------------------------- |
  | **Open**        | New task, or **Reopen** a done task                            | Shown everywhere                                                |
  | **In progress** | Open / In progress toggle in the sheet                         | Shown everywhere, row says "In progress"                        |
  | **Done**        | Row checkbox, or **Mark done** in the sheet (not for routines) | Leaves the Matrix; still in search; its slots show muted with ✓ |
  | **Archived**    | **Archive** in the sheet (confetti for a Q4 task)              | Disappears from the app for good (problem 1)                    |

- **Delete** a task (sheet → **Delete** → "Delete permanently?"). This erases
  the task, all its slots and check-offs. It can't be undone.
- After marking a task **done** or **archived** while it still has future
  slots, a toast offers **Remove future blocks**. Slots are never removed
  without asking.

### Can't

- Tag a task. (The database has tag tables; nothing uses them.)
- Undo a change, restore an archived task, or recover a deleted one (except
  by importing an older backup).
- Change status from the task row except for **done**.

### Where each status appears

| Status             | Matrix | Triage     | Calendar deadlines | Calendar slots       | Dashboard lists | Search   | Export |
| ------------------ | ------ | ---------- | ------------------ | -------------------- | --------------- | -------- | ------ |
| Open / In progress | ✓      | Inbox only | ✓                  | ✓                    | ✓               | ✓        | ✓      |
| Done               | —      | —          | —                  | muted ✓              | —               | ✓ "done" | ✓      |
| Archived           | —      | —          | —                  | untitled (problem 1) | —               | —        | ✓      |

"Dashboard lists" are Due & overdue and Routines; the Dashboard's list of
today's slots shows slots whatever their task's status.

Any change to a task, even ticking a checklist item, updates its "last
changed" time (`updated_at`). The calendar relies on that time (problem 2).

---

## 3. Matrix and triage

### Can

- See the **Inbox**, the **four quadrant boards**, and a **Routines** lane
  below them (shown only if you have routines). Only open and in-progress
  items appear.
- **Drag** a task onto a row of another board to move it there at that spot,
  onto a board's background to move it to the end, or within a board to
  reorder. Works with a mouse, with touch (hold 200ms), and with the keyboard
  on the row's grip handle (Space to lift, ↑/↓ to reorder, ←/→ to change
  board, Space to drop).
- Get a warning when **Q1 has more than 5** items: "Q1 has N tasks —
  schedule, delegate, or delete some?"
- **Triage** (`/triage`, via the yellow **Triage** button that shows while the
  Inbox has tasks): one Inbox task at a time, oldest first. Press **1–4** or
  tap a quadrant; **Esc** or ✕ to leave. Ends with "Inbox zero".
- See each task's **next slot** in its time cell (e.g. "Tue 9:00"), or
  `--:--` if it has none.

### Can't

- Drag a task onto the calendar, or drag between the Matrix and the Routines
  lane. Routines always sit in their lane, never in a quadrant or triage.
- Skip a task in triage.
- Get warnings for other quadrants.
- Rely on the time cell for slots beyond this week: a task booked only for
  next week shows `--:--` (problem 5).

---

## 4. Routines

### Can

- Make any task a routine (sheet → Type → Routine) repeating **daily** or
  **weekly**. Its row says "Every day" / "Every week".
- **Tick it off for today** with the row checkbox (or **Done today** in the
  sheet). Tomorrow it's unticked again. Every tick is kept as history.
- **End** it with **Archive** ("End this routine?"). Its history stays in the
  database.
- **Delete** it, erasing the routine, its slots and all its history.

### Can't

- Mark a routine done. It stays open until archived or deleted.
- Tick off a day other than today.
- See its history anywhere in the app (streaks, past ticks). It's only in the
  JSON export.
- See an ended routine again (problem 1).

A routine's cadence and its slot's repeat setting are separate. The schedule
picker suggests the routine's cadence, but you can pick another.

---

## 5. Scheduling

### Can

- Open the **schedule picker** from a task's time cell on the Matrix page and
  choose **date**, **start**, **end** and **repeats** (does not repeat /
  daily / weekly). It suggests the next half hour, and an end time based on
  the task's estimate (or 1 hour).
- Give one task **as many slots as you like**.
- **Remove** a slot with ✕ on the calendar or in the task sheet. Removing a
  repeating slot asks first and removes the **whole series**, past
  occurrences included. The task stays.
- **Save** takes you to that day on the Calendar.

### Can't

- Schedule from the Calendar, the Dashboard, triage or the palette. Only a
  task row's time cell opens the picker.
- Move, resize or edit a slot. To change it, remove it and schedule again.
- Make a slot that crosses midnight.
- End a series on a date, or skip a single occurrence.
- Undo removing a slot.

When a task is marked done, its series stops showing after that moment. The
app works that moment out from the task's last-changed time, which is
fragile (problem 2). **Remove future blocks** deletes future one-off slots
and turns an already-started series into a single slot, which hides its past
occurrences (problem 3).

---

## 6. Calendar

### Can

- Switch **Day / Week / Month**, step **Previous / Today / Next**. Weeks start
  Monday. Phones and tablets (≤ 1023px) open in Day view.
- **Week**: seven day boards with start times, an hours-booked bar coloured
  by quadrant (full bar = 8 hours) and deadlines; pick a day to see its
  timetable below.
- **Day**: a **NOW band** (the slot on now, the next one, how many are due
  today, an overdue count) and a **24-hour timetable** with a NOW line.
  Overlapping slots sit side by side.
- **Month**: up to 3 markers per day (deadlines first) plus "+N"; click a day
  to open it.
- See **deadlines** of open and in-progress tasks, and **overdue** ones
  (deadline before today) in red with a warning icon.
- Click a slot in the timetable to open its task.

### Can't

- Create, move or resize slots here (see §5).
- See ticked-off routine occurrences as ticked except in the Day/Week
  timetable.
- Update live from other devices; it catches up on reload or when the window
  regains focus (problem 6).

---

## 7. Dashboard

### Can

- See **Due & overdue**: everything overdue (oldest first), then each of the
  next 7 days (today included) that has something due.
- See **Today at a glance**: today's slots with a moving NOW marker, and every
  routine with a checkbox to tick it off for today. Click a slot to open its
  task.
- **Export & backup** (§10).

### Can't

- Show a weekly review: time per quadrant, share of time on Q2, or trends.
  (There was one in v1.0; it was removed. `/review` now redirects here.)

---

## 8. Notes

### Can

- Create, rename and delete notes (delete asks first and is permanent).
- Type and have it **autosaved** (0.8 seconds after you stop, and when you
  switch notes).
- Switch notes from a list; each note has its own link (`?note=<id>`).
- Find notes from the palette search.

### Can't

- See formatting: the body is plain text, even though it's stored as
  markdown. (Task notes, by contrast, do render markdown.)
- Link a note to a task.
- Get live updates from another device (problem 6).

---

## 9. Search and shortcuts

### Can

- **Ctrl K / ⌘K** opens the palette on every signed-in page except `/triage`.
  Type 2+ characters to search task titles and notes (not archived) and note
  titles and bodies, up to 20 of each, case-insensitive. The characters
  `% _ , ( ) . "` are ignored.
- Palette actions: **New task**, go to **Triage / Matrix / Notes / Calendar /
  Dashboard**, **toggle theme**.
- Shortcuts: Enter in the Add field; 1–4 and Esc in triage; keyboard drag on a
  grip handle.

### Can't

- Triage, schedule or change a task's status from the palette.
- Use other shortcuts: there is no "new task" key and no "complete" key.

---

## 10. Export and import

On the Dashboard's **Export & backup** row. Files are named
`eisenhower-note-<date>.<ext>`.

| Format       | What's in it                                                                                                                                          |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **JSON**     | All tasks (archived too), slots, routine check-offs, tags and notes. Not which tag is on which task.                                                  |
| **Markdown** | Tasks grouped Inbox, Q1–Q4 with checkboxes, deadline/estimate/repeat labels, slots from a week back to three weeks ahead, task notes; then all notes. |
| **ICS**      | One-off slots from now to 35 days ahead, and every series as never-ending. Times in UTC.                                                              |

**Import JSON** restores a JSON export into the signed-in account. Rows with
the same id are **overwritten** with the file's version; nothing is
duplicated. If it fails partway, what was already written stays (problem 4).

---

## 11. Accounts, devices, sync

### Can

- **Sign up and sign in with email + password**; reset a forgotten password by
  email (new password 6+ characters). Whether sign-up needs email
  confirmation is a Supabase setting.
- Use it on **desktop and phone**: header tabs on desktop, a bottom tab bar on
  phones, 44px touch targets, no sideways scrolling.
- Use it **fully by keyboard**, including drag-and-drop. Accessibility is
  checked automatically (axe, WCAG 2.1 AA).
- **Sync between devices**: on the Matrix, Triage and Dashboard, changes from
  another device appear within seconds.
- **Light / dark theme**, following the system by default; toggle in the
  header or palette.
- **Install** it as an app (PWA).

### Can't

- Sign in with Google.
- Work offline: a full-screen "offline" notice covers the app until the
  connection returns. Nothing is stored for offline use.
- Share tasks or collaborate. Each account sees only its own data (enforced
  by the database).

---

## 12. Known problems

Things that work incorrectly today, most serious first. The fixes are in
[`OVERHAUL_PLAN.md`](OVERHAUL_PLAN.md).

| #   | Problem                                                                                                                                                                                                                                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Archived tasks vanish for good.** The app never loads them again: their calendar slots show untitled and uncoloured, a repeating slot keeps repeating forever, and the task can't be found or restored.                                                        |
| 2   | **A done task's series ends at its "last changed" time.** Any later change (fixing a typo, ticking a checklist item, re-importing a backup) moves that end, and old occurrences reappear. Reopening a done task brings back every occurrence in between.         |
| 3   | **Remove future blocks hides history.** On a series that already started, it turns the series into one slot, so its past occurrences disappear from the calendar.                                                                                                |
| 4   | **Import overwrites.** It replaces anything edited since the export, isn't all-or-nothing, and refreshes every task's "last changed" time (which triggers problem 2).                                                                                            |
| 5   | **A task booked only for next week shows `--:--`** on the Matrix, as if it had no slot.                                                                                                                                                                          |
| 6   | **Calendar and Notes don't update live** from other devices.                                                                                                                                                                                                     |
| 7   | **The calendar file is inaccurate.** Series never end (even for done or archived tasks); UTC times make weekly events shift an hour across daylight-saving changes; the on-screen text says "this week + the next 4" but earlier days of this week are left out. |
| 8   | **The database allows inconsistent tasks.** A plain task can have a repeat cadence, and a routine can be set to done. A slot can point at another account's task (ownership isn't checked across tables).                                                        |
| 9   | **After 23:00 the schedule picker opens with an error**, because the suggested end time is past midnight.                                                                                                                                                        |
| 10  | **The installed app's theme colour** is still the old indigo (`app/manifest.ts`).                                                                                                                                                                                |

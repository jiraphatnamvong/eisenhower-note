# Eisenhower Note — What It Does

A description of the app **as it is today** (v1.9, released 2026-12-20). It is the only description of behaviour: if the code changes
what a user can do, this file changes in the same commit.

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
- Show a **homepage** at `/` that explains the app, and let visitors **try
  it without an account**: "Try the demo" opens a private sample workspace
  (§11). The workspace itself starts at `/matrix` (§12).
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

---

## 1. Words used here

| Word           | Meaning                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| **Task**       | Something to do once.                                                                                          |
| **Routine**    | Something to do repeatedly, daily or weekly, ticked off per day.                                               |
| **Inbox**      | Where new tasks land before they're sorted (quadrant 0).                                                       |
| **Quadrant**   | 1 **Do** (urgent + important) · 2 **Schedule** (important) · 3 **Delegate** (urgent) · 4 **Delete** (neither). |
| **Slot**       | A task booked into a time range. Stored as a _block_ (`scheduled_blocks`).                                     |
| **Series**     | A slot that repeats daily or weekly from its first date until its task is marked done (or forever).            |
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

  | Field         | Options                                                                                    |
  | ------------- | ------------------------------------------------------------------------------------------ |
  | Title         | Required, can't be blank                                                                   |
  | Type          | Task · Routine (a routine also needs **Repeats**: Daily · Weekly)                          |
  | Quadrant      | Inbox · 1 · 2 · 3 · 4                                                                      |
  | Deadline      | A calendar day, or none                                                                    |
  | Est. duration | None · 30m · 1h · 2h · 3h                                                                  |
  | Notes         | Markdown (with `$…$` math) with Edit / Preview; ticking a `- [ ]` checklist item saves now |
  | Scheduled     | The task's slots, each with ✕ to remove it                                                 |

  **Save** writes all fields at once and closes the sheet.

- **Change status**:

  | Status          | How you get there                                                                | What happens                                                                                       |
  | --------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
  | **Open**        | New task, or **Reopen** a done task                                              | Shown everywhere                                                                                   |
  | **In progress** | Open / In progress toggle in the sheet                                           | Shown everywhere, row says "In progress"                                                           |
  | **Done**        | Row checkbox or **Mark done** (tasks); **End routine** (routines, shown "Ended") | Leaves the Matrix; still in search; its slots show muted with ✓; its repeating slots stop from now |

- **Delete** a task (sheet → **Delete** → "Delete permanently?"). This erases
  the task, all its slots and check-offs. It can't be undone. Deleting a Q4
  task gets a burst of confetti: dropping what doesn't matter is a win.
- After marking a task **done** while it still has slots that haven't
  started, a toast offers **Remove future blocks**. Slots are never removed
  without asking; past occurrences always stay on the calendar.
- After **Reopen**, if the task's repeating slots ended when it was marked
  done, a toast offers **Resume** to start them again at the same time of day (and
  weekday, for weekly), from the next such slot on. The time in between
  stays empty.

### Can't

- Tag a task.
- Undo a change, or recover a deleted task (except by importing an older
  backup).
- Change status from the task row except for **done**.

### Where each status appears

| Status             | Matrix | Triage     | Calendar deadlines | Calendar slots | Dashboard lists | Search                      | Export |
| ------------------ | ------ | ---------- | ------------------ | -------------- | --------------- | --------------------------- | ------ |
| Open / In progress | ✓      | Inbox only | ✓                  | ✓              | ✓               | ✓                           | ✓      |
| Done               | —      | —          | —                  | muted ✓        | —               | ✓ "done" (routines "ended") | ✓      |

"Dashboard lists" are Due & overdue and Routines; the Dashboard's list of
today's slots shows slots whatever their task's status.

Any change to a task, even ticking a checklist item, updates its "last
changed" time (`updated_at`).

---

## 3. Matrix and triage

### Can

- See the **Inbox**, the **four quadrant boards**, and a **Routines** lane
  below them (shown only if you have routines). Only open and in-progress
  items appear.
- **Drag** a task onto a row of another board to move it there at that spot,
  onto a board's background to move it to the end, or within a board to
  reorder. While you drag, the board you're over makes room where the task
  will land (Esc puts everything back). Works with a mouse, with touch (hold 200ms), and with the keyboard
  on the row's grip handle (Space to lift, ↑/↓ to reorder, ←/→ to change
  board, Space to drop).
- Get a warning when **Q1 has more than 5** items: "Q1 has N tasks —
  schedule, delegate, or delete some?"
- **Triage** (`/triage`, via the yellow **Triage** button that shows while the
  Inbox has tasks): one Inbox task at a time, oldest first. Press **1–4** or
  tap a quadrant; **Esc** or ✕ to leave. Ends with "Inbox zero".
- See each task's **next slot** in its time cell: "Tue 9:00" if it's within
  the next 6 days, "Oct 6 9:00" if later, or `--:--` if it has none. A slot
  counts until it ends. A one-off slot from this week that has ended while
  the task is still open shows as a grey **MISSED** plate with the time
  struck out (never yellow, which means time still to come), until you give
  the task a new time or the week ends.

### Can't

- Drag a task onto the calendar, or drag between the Matrix and the Routines
  lane. Routines always sit in their lane, never in a quadrant or triage.
- Skip a task in triage.
- Get warnings for other quadrants.

---

## 4. Routines

### Can

- Make any task a routine (sheet → Type → Routine) repeating **daily** or
  **weekly**. Its row says "Every day" / "Every week".
- **Tick it off for today** with the row checkbox (or **Done today** in the
  sheet). Tomorrow it's unticked again. Every tick is kept as history.
- **End** it with **End routine** ("End this routine?"). It leaves the Matrix
  and shows as "Ended"; its tick history and past slots stay, and its
  repeating slots stop from now.
- **Reopen** an ended routine (find it in the palette search), and resume its
  repeating slots from today.
- **Delete** it, erasing the routine, its slots and all its history.

### Can't

- Tick off a day other than today.
- See its history anywhere in the app (streaks, past ticks). It's only in the
  JSON export.

A routine's cadence and its slot's repeat setting are separate. The schedule
picker suggests the routine's cadence, but you can pick another.

---

## 5. Scheduling

### Can

- Open the **schedule picker** from a task's time cell on the Matrix page and
  choose **date**, **start**, **end** and **repeats** (does not repeat /
  daily / weekly). It suggests the next half hour, and an end time based on
  the task's estimate (or 1 hour); if that slot would run past (or start at) midnight, it
  suggests tomorrow at 09:00 instead.
- Give one task **as many slots as you like**.
- **Remove** a slot with ✕ on the calendar or in the task sheet. Removing a
  repeating slot asks first and removes the **whole series**, past
  occurrences included. The task stays.
- **Save** keeps you on the Matrix: the picker closes and the task's time
  cell shows the new slot as a yellow plate. The Calendar stays where you
  left it.

### Can't

- Schedule from the Calendar, the Dashboard, triage or the palette. Only a
  task row's time cell opens the picker.
- Move, resize or edit a slot. To change it, remove it and schedule again.
- Make a slot that crosses midnight.
- End a series on a date, or skip a single occurrence.
- Undo removing a slot.

When a task is marked done (or a routine ended), the database records that
moment as the end of each of its repeating slots. Occurrences before it stay
on the calendar; none appear after it, even if the task is edited later.
Reopening doesn't restart them by itself; the **Resume** toast does.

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
  (There was one in v1.0; it was removed. `/review` now redirects here, §12.)

---

## 8. Notes

### Can

- Create, rename and delete notes (delete asks first and is permanent).
- Type and have it **autosaved** (0.8 seconds after you stop, and when you
  switch notes).
- Switch notes from a list; each note has its own link (`/notes/<id>`).
- Find notes from the palette search.
- Switch between **Edit** (the default) and **Preview**, which shows the
  markdown formatted: headings, lists, tables, code, links (they open in a
  new tab) and checklists you can tick (a tick edits the text and
  autosaves).
- Write **math** in LaTeX, here and in task notes: `$…$` inside a line,
  `$$…$$` on their own lines (or a ` ```math ` block) for a formula
  on its own line. Prices stay text: a `$` only opens math at the start or
  after a space, and only closes it before a space, punctuation or the line's
  end, so "$5 and $10" is not math. A mistake shows as red text instead of
  breaking the note. The export keeps the `$…$` source.

### Can't

- Format while you type: formatting shows only in Preview.
- Insert math from a toolbar or button: it's typed.
- Link a note to a task.
- See another device's edits to the note you have open: its text is kept
  as you left it, so a refresh never overwrites your typing. (The list and
  other notes do update live.)

---

## 9. Search and shortcuts

### Can

- **Ctrl K / ⌘K** opens the palette on every signed-in page except `/triage`.
  Type 2+ characters to search task titles and notes (done tasks included) and note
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

| Format       | What's in it                                                                                                                                                                                                                       |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **JSON**     | A full backup (version 2): all tasks (done too), slots (with when a series ended), routine check-offs and notes.                                                                                                                   |
| **Markdown** | Tasks grouped Inbox, Q1–Q4 with checkboxes, deadline/estimate/repeat labels, slots from a week back to three weeks ahead, task notes; then all notes.                                                                              |
| **ICS**      | One-off slots from this week's Monday through the next 4 weeks, and every series (ending where it ended). Local times, with the time zone named for Google/Apple Calendar, so weekly slots keep their time across daylight saving. |

**Import JSON** restores a backup into the signed-in account, after a
"Restore from this backup?" confirm:

- It **adds** everything in the file that isn't in the account yet and
  **never changes or removes** anything that's already there. Importing the
  same file twice adds nothing the second time.
- Slots and check-offs whose task isn't in the account are skipped.
- It's **all or nothing**: if anything in the file is invalid, nothing is
  written.
- Afterwards it says what it added, e.g. "Added 3 tasks and 1 note. 40 items
  were already here or had no matching task."
- Older (v1.1) backups work too: archived tasks come back as done, and tags
  are ignored.

---

## 11. Accounts, devices, sync

### Can

- **See the homepage**: `/` explains the app (a sample "Today" board where
  pressing the dashed `--:--` gives the last task a time, the four
  quadrants, screenshots of the real pages) and links to Try the demo,
  Create an account (`/signup`) and Sign in. It is the same page signed in
  or out; signed in, the header's **Sign in** becomes **Open workspace**
  (`/matrix`). The app's pages send signed-out visitors to `/login`.
- **Sign up** (`/signup`, "Create your account") **and sign in** (`/login`)
  **with email + password**; each page links to the other (**Sign up** /
  **Sign in**), and the logo on these pages leads back to the homepage. Signing in, signing up or starting the demo opens the
  Matrix. Reset a forgotten password by
  email (new password 6+ characters). Whether sign-up needs email
  confirmation is a Supabase setting.
- **Try the demo** without an account: the button on the homepage and the
  sign-in page signs the visitor in as a **guest** and opens a sample workspace laid out on
  their own clock: 13 tasks across the Inbox, the four quadrants and two
  routines, six slots this week (one daily, one weekly), five past
  check-offs, and a "Welcome to the demo" note listing things to try. The
  guest can use every part of the workspace. A "Guest demo" strip under
  the header says the data is private and deleted after 7 days, with two
  ways out (also in the account menu, in place of Sign out): **Create an
  account** ends the guest session and opens "Create your account" (the
  sample data stays behind), and **Leave demo** ends it and returns to the
  homepage. Coming back to the site while still a guest reopens the same
  workspace. Each click makes a new, empty
  guest; Supabase allows 30 an hour from one IP address ("Too many demos
  started from here"). Someone already signed in who presses it just goes
  to their own Matrix. **`/demo`** is a shareable link that does the same
  on arrival (showing "Opening the demo…", or the error with Try again);
  link previews and search engines don't start it.
- Use it on **desktop and phone**: header tabs on desktop, a bottom tab bar on
  phones, 44px touch targets, no sideways scrolling.
- Use it **fully by keyboard**, including drag-and-drop. Accessibility is
  checked automatically (axe, WCAG 2.1 AA).
- **Sync between devices**: on every signed-in page, changes from another
  device appear within seconds.
- **See what is still loading**: while a page's data loads, its boards keep
  their layout with placeholder rows, and empty messages ("Inbox zero",
  "No timeboxes", "Nothing due this week") appear only once the data is
  known to be empty. If loading fails with nothing to show, the Matrix,
  Notes and Triage say so with a Retry.
- **Light / dark theme**, following the system by default; toggle in the
  header or palette.
- **Install** it as an app (PWA).

### Can't

- Sign in with Google.
- Keep a guest workspace: it's deleted, with everything in it, 7 days after
  it was made (by the daily clean-up), and leaving the demo can't be undone.
  A guest can't turn the demo into a real account.
- Work offline: a full-screen "offline" notice covers the app until the
  connection returns. Nothing is stored for offline use.
- Share tasks or collaborate. Each account sees only its own data (enforced
  by the database).

---

## 12. URLs

`/` is always the homepage; nothing about the address depends on being
signed in. App pages are short, lowercase, one word each, with no `/app`
prefix. Old addresses keep working through permanent (308) redirects,
straight to the new page; they stay for good.

| Address                                   | Page                                                         | Who                                |
| ----------------------------------------- | ------------------------------------------------------------ | ---------------------------------- |
| `/`                                       | Homepage                                                     | everyone                           |
| `/login` · `/signup` · `/forgot-password` | Sign in · Create your account · reset request                | signed out (signed in → `/matrix`) |
| `/reset-password`                         | Choose a new password (from the email link)                  | recovery session                   |
| `/demo`                                   | Starts the guest demo                                        | everyone (signed in → `/matrix`)   |
| `/matrix`                                 | Matrix (the workspace's start; the installed app opens here) | signed in                          |
| `/notes` · `/notes/<id>`                  | Notes · one note                                             | signed in                          |
| `/calendar` · `/dashboard` · `/triage`    | Calendar · Dashboard · Triage                                | signed in                          |

Signed-out visitors to a signed-in page go to `/login`, and so does a
session Supabase no longer accepts (expired, or its user deleted, such as a
guest after 7 days); only when Supabase can't be reached does the page stay
with a "Can't reach Supabase" notice.

**Old addresses → new**: `/welcome` → `/`, `/review` → `/dashboard`,
`/login?mode=sign-up` → `/signup`, `/notes?note=<id>` → `/notes/<id>`. Before
v1.7, `/` showed the Matrix to signed-in users; such a bookmark now opens the
homepage, whose **Open workspace** leads back.

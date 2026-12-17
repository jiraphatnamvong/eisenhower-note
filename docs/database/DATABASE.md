# The Eisenhower Note Database: A Learning Guide

This guide walks through every table in the app's database: what each one is
for, its columns and rules, sample rows, and the queries the app runs against
it. Every SQL example here was run against [`schema.sql`](schema.sql), and the
results shown are the real output.

| File                        | What it is                                                                 |
| --------------------------- | -------------------------------------------------------------------------- |
| [`../SPEC.md`](../SPEC.md)  | What the app _does_ with these tables, and what it can't do                |
| [`schema.sql`](schema.sql)  | The whole database in one commented script (migrations 0001–0007 combined) |
| `supabase/migrations/*.sql` | The **source of truth**: what actually ran on the real project, in order   |
| `src/lib/data/*.ts`         | The only app code that reads or writes the database                        |
| `src/lib/data/types.ts`     | TypeScript shapes that mirror each table                                   |

> **Don't run `schema.sql` or the examples on the real project.** Use a new,
> empty Supabase project, or plain Postgres (see
> [Practising without Supabase](#15-practising-without-supabase)).

---

## Contents

1. [The big picture](#1-the-big-picture)
2. [Concepts you need first](#2-concepts-you-need-first)
3. [Sample data used in this guide](#3-sample-data-used-in-this-guide)
4. [`tasks`](#4-tasks)
5. [`scheduled_blocks`](#5-scheduled_blocks)
6. [`task_completions`](#6-task_completions)
7. [`notes`](#7-notes)
8. [Indexes](#8-indexes)
9. [Triggers](#9-triggers)
10. [Row Level Security](#10-row-level-security-rls)
11. [Realtime](#11-realtime)
12. [Restoring a backup: `import_backup`](#12-restoring-a-backup-import_backup)
13. [Try to break it](#13-try-to-break-it)
14. [Known weaknesses and how to fix them](#14-known-weaknesses-and-how-to-fix-them)
15. [Practising without Supabase](#15-practising-without-supabase)
16. [Handy inspection queries](#16-handy-inspection-queries)

---

## 1. The big picture

The app is an Eisenhower matrix plus a calendar. Here is how one task moves
through the tables:

1. You type "Finish tax return". A row goes into **`tasks`** with
   `quadrant = 0`, which means _inbox_.
2. You sort it into "Do" (urgent and important). Its `quadrant` changes to `1`.
3. You book Monday 9:00–10:30 for it. A row goes into **`scheduled_blocks`**.
4. You finish it. Its `status` changes to `'done'`. If it had a repeating
   slot, the database ends that series at this moment.

A **routine** such as "Meditate" is also a row in `tasks`: one whose
`repeats` is `'daily'` or `'weekly'` instead of `'none'`. You don't finish it;
you tick it each day, and each tick is one row in **`task_completions`**.

**`notes`** stands on its own.

```mermaid
erDiagram
    AUTH_USERS ||--o{ TASKS : owns
    AUTH_USERS ||--o{ NOTES : owns
    TASKS ||--o{ SCHEDULED_BLOCKS : "booked into"
    TASKS ||--o{ TASK_COMPLETIONS : "ticked on (routines)"

    TASKS {
        uuid id PK
        uuid user_id FK
        text title
        text notes_md
        smallint quadrant "0 inbox, 1-4"
        task_status status
        date deadline
        smallint est_minutes
        recurrence_rule repeats "none = task, else routine"
        float8 position
        timestamptz created_at
        timestamptz updated_at
    }
    SCHEDULED_BLOCKS {
        uuid id PK
        uuid task_id FK
        uuid user_id FK
        timestamptz start_at
        timestamptz end_at
        recurrence_rule recurrence
        timestamptz repeat_until "series end, null = forever"
        timestamptz created_at
        timestamptz updated_at
    }
    TASK_COMPLETIONS {
        uuid id PK
        uuid task_id FK
        uuid user_id FK
        date occurrence_date
        timestamptz created_at
    }
    NOTES {
        uuid id PK
        uuid user_id FK
        text title
        text content_md
        timestamptz created_at
        timestamptz updated_at
    }
```

`||--o{` reads as "one … to zero or more …". For example, one task can have
zero or more scheduled blocks.

---

## 2. Concepts you need first

| Concept                     | One-line meaning                                                                                            | Where it shows up here                                      |
| --------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| **Primary key (PK)**        | The column that uniquely identifies a row                                                                   | `id` on every table                                         |
| **UUID**                    | A random 128-bit ID such as `a0000000-…-0001`. It can be created anywhere without asking the database first | `default gen_random_uuid()`                                 |
| **Foreign key (FK)**        | "This value must exist in that other table"                                                                 | `scheduled_blocks (task_id, user_id) → tasks (id, user_id)` |
| **`on delete cascade`**     | When the parent row is deleted, delete the child rows too                                                   | Deleting a task deletes its blocks and ticks                |
| **`check` constraint**      | A yes/no rule every row must pass                                                                           | `quadrant between 0 and 4`                                  |
| **`unique` constraint**     | No two rows may share this value (or combination of values)                                                 | One tick per routine per day                                |
| **Enum**                    | A type that only allows a fixed list of words                                                               | `task_status`: `open`, `in_progress`, `done`                |
| **`default`**               | The value Postgres fills in when you leave the column out                                                   | `status` defaults to `'open'`                               |
| **`null`**                  | "No value". `not null` forbids it                                                                           | `deadline` may be null; `title` may not                     |
| **Index**                   | A sorted lookup structure that makes searches fast                                                          | [Section 8](#8-indexes)                                     |
| **Trigger**                 | A function Postgres runs by itself when a row changes                                                       | [Section 9](#9-triggers)                                    |
| **RLS**                     | Row Level Security: per-row rules about who can see or change what                                          | [Section 10](#10-row-level-security-rls)                    |
| **`date` vs `timestamptz`** | `date` is a calendar day. `timestamptz` is an exact moment, stored in UTC                                   | `deadline` is a date; `start_at` is a timestamptz           |

**Normalization** in one sentence: store each fact in exactly one place. The
task's title lives only in `tasks`. A block stores `task_id` and gets the title
by _joining_, so renaming the task never leaves a stale copy behind.

---

## 3. Sample data used in this guide

There are two users. **Alice** (`aaaaaaaa-…-0001`) has tasks, routines and a
note. **Bob** (`bbbbbbbb-…-0002`) has one task; he's there to show that users
can't see each other's data.

In the Supabase SQL editor you run as the `postgres` admin role. That role
skips RLS, and `auth.uid()` is null there, so the examples set `user_id`
explicitly. The app never sends `user_id`; Postgres fills it in (see
[section 10](#10-row-level-security-rls)).

> **On a real Supabase project,** first create two users under
> **Authentication → Users → Add user**. Then replace the two user IDs below
> with theirs, because `user_id` must point at a real row in `auth.users`.

```sql
-- Alice: three tasks
insert into public.tasks (id, user_id, title, quadrant, deadline, est_minutes, position) values
  ('a0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Finish tax return', 1, '2026-09-30', 90, 1024),
  ('a0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'Plan Q4 goals',     2, null,         60, 2048),
  ('a0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 'Reply to landlord', 0, null,       null, 3072);

-- Alice: two routines (a routine is a task that repeats)
insert into public.tasks (id, user_id, title, quadrant, repeats, position) values
  ('a0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', 'Meditate',      2, 'daily',  4096),
  ('a0000000-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-000000000001', 'Weekly review', 2, 'weekly', 5120);

-- Alice: a one-off slot and a daily series
insert into public.scheduled_blocks (task_id, user_id, start_at, end_at, recurrence) values
  ('a0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-09-28 09:00+00', '2026-09-28 10:00+00', 'none'),
  ('a0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-09-21 07:00+00', '2026-09-21 07:15+00', 'daily');

-- Alice meditated on the 25th and 26th
insert into public.task_completions (task_id, user_id, occurrence_date) values
  ('a0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-09-25'),
  ('a0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-09-26');

-- Alice: a note
insert into public.notes (user_id, title, content_md) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Tax documents', E'- [ ] payslips\n- [x] bank statement');

-- Bob: one task
insert into public.tasks (id, user_id, title, quadrant) values
  ('b0000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000002', 'Bob''s secret plan', 1);
```

Two small SQL tricks appear above:

- `''` inside a string is an escaped single quote: `'Bob''s'` becomes _Bob's_.
- `E'…\n…'` lets `\n` mean a newline.

---

## 4. `tasks`

**What it is for:** every card on the Matrix page, both one-off tasks and
routines. It is the center of the schema; every other table except `notes`
points at it.

### Columns

| Column                      | Type               | Rule / default                                    | Meaning                                                           |
| --------------------------- | ------------------ | ------------------------------------------------- | ----------------------------------------------------------------- |
| `id`                        | uuid               | PK, random                                        | The task's identity                                               |
| `user_id`                   | uuid               | not null, default `auth.uid()`, FK → `auth.users` | Owner                                                             |
| `title`                     | text               | not null, not blank                               | What the card says                                                |
| `notes_md`                  | text               | nullable                                          | Markdown body shown in the task sheet (it can hold checklists)    |
| `quadrant`                  | smallint           | 0–4, default 0                                    | **0 = Inbox**, 1 = Do, 2 = Schedule, 3 = Delegate, 4 = Delete     |
| `status`                    | `task_status` enum | default `'open'`                                  | `open` → `in_progress` → `done`                                   |
| `deadline`                  | date               | nullable                                          | Due day (no time of day)                                          |
| `est_minutes`               | smallint           | null or > 0                                       | Time estimate; the schedule picker uses it as the default length  |
| `repeats`                   | `recurrence_rule`  | default `'none'`                                  | `'none'` = a one-off task; `'daily'` / `'weekly'` = a **routine** |
| `position`                  | float8             | default 0                                         | Manual order inside a quadrant (drag to reorder)                  |
| `created_at` / `updated_at` | timestamptz        | `now()`; trigger keeps `updated_at` fresh         | Bookkeeping                                                       |

**What makes a routine:** nothing but `repeats`. There's no separate "type"
column that could disagree with it, so a "routine that never repeats" can't
exist. Ending a routine sets its `status` to `'done'`, like finishing a task;
the app then shows it as "Ended".

**One more rule:** `unique (id, user_id)`, named `tasks_id_user_id_key`. It
looks pointless, since `id` alone is already unique, but it lets
`scheduled_blocks` and `task_completions` point at the _pair_. See
[section 5](#a-block-belongs-to-its-tasks-owner).

### Why is `position` a decimal?

Dragging "C" between A (1024) and B (2048) gives C the midpoint, **1536**.
Only C's row changes. With whole-number positions (1, 2, 3…) you would have to
renumber every row below the drop point. New tasks get `last + 1024`, which
leaves plenty of room for future midpoints. The logic is in
`src/lib/ordering.ts`.

```sql
-- Drag "Reply to landlord" out of the inbox, between positions 1024 and 2048 in quadrant 2
update public.tasks
set quadrant = 2, position = (1024 + 2048) / 2.0
where id = 'a0000000-0000-0000-0000-000000000003'
returning title, quadrant, position;
```

| title             | quadrant | position |
| ----------------- | -------- | -------- |
| Reply to landlord | 2        | 1536     |

### Example queries

**The Matrix page:** active one-off tasks by quadrant, in drag order.
Routines are left out because they have their own lane, whatever their
`quadrant` says.

```sql
select quadrant, title, status, position
from public.tasks
where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  and status in ('open', 'in_progress')
  and repeats = 'none'
order by quadrant, position;
```

| quadrant | title             | status | position |
| -------- | ----------------- | ------ | -------- |
| 0        | Reply to landlord | open   | 3072     |
| 1        | Finish tax return | open   | 1024     |
| 2        | Plan Q4 goals     | open   | 2048     |

(The app actually loads every task in one query and does this split in the
browser; the SQL shows the same rule.)

**Dashboard, "Due & overdue":** anything overdue, plus anything due today
or in the next 6 days, that isn't finished. Subtracting two `date`s gives a
number of days.

```sql
select title, deadline, deadline - date '2026-09-26' as days_left
from public.tasks
where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  and deadline < date '2026-09-26' + 7
  and status <> 'done'
order by deadline;
```

| title             | deadline   | days_left |
| ----------------- | ---------- | --------- |
| Finish tax return | 2026-09-30 | 4         |

**How many unfinished tasks are in each quadrant** (`group by` + `count`):

```sql
select quadrant, count(*)
from public.tasks
where user_id = 'aaaaaaaa-0000-0000-0000-000000000001' and status <> 'done'
group by quadrant
order by quadrant;
```

| quadrant | count |
| -------- | ----- |
| 0        | 1     |
| 1        | 1     |
| 2        | 3     |

### How the app talks to it

The app doesn't write SQL. It uses supabase-js, which sends HTTP requests to
**PostgREST**, and PostgREST turns them into SQL. Here is `listTasks` from
`src/lib/data/tasks.ts`:

```ts
client
  .from("tasks")
  .select("*")
  .order("position", { ascending: true })
  .order("created_at", { ascending: true });
```

becomes roughly:

```sql
select * from tasks
order by position, created_at;       -- .order
-- …plus "where user_id = auth.uid()", added silently by RLS
```

Notice that the app **never filters by `user_id`**. RLS adds that filter for
it. See [section 10](#10-row-level-security-rls).

### Worth knowing

- **`deadline` is a `date`, not a timestamp.** "Due on the 30th" has no time
  of day and no time zone. The app builds dates from the user's _local_
  calendar. Using `toISOString()` in JavaScript would be a bug: it converts to
  UTC, which can be a different day.
- **`done` is as far as a task goes.** A done task leaves the Matrix but stays
  in the database: search finds it and it can be reopened. Real deletion
  (`delete from tasks`) is permanent and also removes the task's blocks and
  ticks, because of the cascades.
- **`updated_at` is just "last changed".** It says nothing about when a task
  was finished. When a series ends is stored on the block itself
  (`scheduled_blocks.repeat_until`), so editing a done task later doesn't
  bring old occurrences back.

---

## 5. `scheduled_blocks`

**What it is for:** committing a task to a time slot. These are the yellow
slots on the Calendar page. One task can have many blocks.

### Columns

| Column                      | Type              | Rule                                               | Meaning                                                        |
| --------------------------- | ----------------- | -------------------------------------------------- | -------------------------------------------------------------- |
| `id`                        | uuid              | PK                                                 | The block's identity                                           |
| `task_id`                   | uuid              | FK with `user_id` → `tasks (id, user_id)`, cascade | The task this slot is for                                      |
| `user_id`                   | uuid              | default `auth.uid()`                               | Owner (copied here so RLS and indexes don't need a join)       |
| `start_at` / `end_at`       | timestamptz       | `end_at > start_at`                                | The exact moments the slot starts and ends                     |
| `recurrence`                | `recurrence_rule` | default `'none'`                                   | `daily` / `weekly` makes this one row stand for a whole series |
| `repeat_until`              | timestamptz       | nullable; only allowed when `recurrence <> 'none'` | The moment a series stops. Null = it goes on forever           |
| `created_at` / `updated_at` | timestamptz       | `now()`; trigger keeps `updated_at` fresh          | Bookkeeping                                                    |

### One row, many occurrences

A daily block starting 2026-09-21 07:00 is **one row**. The database doesn't
store Tuesday's, Wednesday's, and later occurrences. The browser works them
out from `start_at` and `recurrence`, and stops at `repeat_until`
(`src/lib/calendar.ts`, `expandBlocks`).

- **Pro:** a series that never ends costs one row.
- **Con:** SQL alone can't answer "what's on Thursday?", because recurring
  blocks have to be expanded in code.

That's why the week query fetches **"blocks starting this week, plus every
recurring block"**:

```sql
select t.title, b.start_at, b.end_at, b.recurrence
from public.scheduled_blocks b
join public.tasks t on t.id = b.task_id          -- get the title from tasks
where b.user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  and ( (b.start_at >= '2026-09-28' and b.start_at < '2026-10-05')
        or b.recurrence <> 'none' )
order by b.start_at;
```

| title         | start_at               | end_at                 | recurrence |
| ------------- | ---------------------- | ---------------------- | ---------- |
| Meditate      | 2026-09-21 07:00:00+00 | 2026-09-21 07:15:00+00 | daily      |
| Plan Q4 goals | 2026-09-28 09:00:00+00 | 2026-09-28 10:00:00+00 | none       |

"Meditate" started last week, but it's included because it's a daily series.
The browser then projects it onto each day of this week.

The week range is **half-open**: `>= start and < end`. Half-open ranges fit
together with no gaps and no overlaps, so a block starting exactly at midnight
on 2026-10-05 belongs to next week, not this one. Use this pattern for every
time range.

### When a series ends

You never set `repeat_until` by hand. When a task is marked done (or a
routine ended), a trigger sets it to that moment on each of the task's
series that is still running (see [section 9](#9-triggers)). Occurrences
before it stay on the calendar; none appear after it. Reopening the task
leaves `repeat_until` alone: the app offers **Resume**, which adds a _new_
block starting today (`src/lib/series.ts`).

The rule `repeat_until_only_on_series` says
`recurrence <> 'none' or repeat_until is null`: a one-off block has nothing
to end, so it can't have an end date.

### A block belongs to its task's owner

The foreign key here covers **two columns**: `(task_id, user_id)` must match
a task's `(id, user_id)`. So a block can only point at a task that exists
_and_ belongs to the same account. A plain `task_id → tasks.id` key would
only check the first half, and foreign-key checks ignore RLS, so Bob could
have booked a slot on Alice's task if he knew its ID. With the pair, he gets
an error ([section 10](#ownership-across-tables) shows it).

### Cascade in action

```sql
delete from public.tasks where id = 'a0000000-0000-0000-0000-000000000002';  -- "Plan Q4 goals"
select count(*) from public.scheduled_blocks
where task_id = 'a0000000-0000-0000-0000-000000000002';
```

| count |
| ----- |
| 0     |

The block went with the task. The reverse isn't true: removing a slot in the
app (`unlinkBlock`) deletes only the block and keeps the task.

### Worth knowing

- **Why does `timestamptz` show `+00`?** Postgres stores the moment in UTC and
  displays it in the session's time zone. The browser converts it to your
  local time. Always send times with an offset (`'…09:00+07'`) or from
  `Date.toISOString()`, never as bare local strings.
- **Recurrence is stored in two places.** There's `tasks.repeats` (the
  routine's cadence) and `scheduled_blocks.recurrence` (the slot's cadence).
  The schedule picker pre-fills one from the other, but nothing forces them to
  match. A weekly routine can have a daily slot; that's allowed on purpose
  (see [SPEC §4](../SPEC.md#4-routines)).

---

## 6. `task_completions`

**What it is for:** the tick log for routines. "Did Alice meditate on
2026-09-26?" becomes "does a row exist for that routine and that day?".

### Columns

| Column            | Type        | Rule                                               | Meaning                     |
| ----------------- | ----------- | -------------------------------------------------- | --------------------------- |
| `id`              | uuid        | PK                                                 | Row identity                |
| `task_id`         | uuid        | FK with `user_id` → `tasks (id, user_id)`, cascade | Which routine               |
| `user_id`         | uuid        | default `auth.uid()`                               | Owner                       |
| `occurrence_date` | date        | **unique together with `task_id`**                 | Which local day it was done |
| `created_at`      | timestamptz | `now()`                                            | When the tick was made      |

The foreign key works just like the one on `scheduled_blocks`: a tick belongs
to the same account as its routine.

### Why not a `done` flag on the task?

A routine is done _today_ and not done _tomorrow_. One true/false flag can't
remember history. A row per day can: today the app only asks "is it done
today?", but the history is kept, so streaks or weekly totals could be added
without a schema change. Unticking deletes the row.

### Ticking is idempotent

"Idempotent" means doing it twice has the same effect as doing it once. The
`unique (task_id, occurrence_date)` constraint makes that possible:

```sql
insert into public.task_completions (task_id, user_id, occurrence_date)
values ('a0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-09-26')
on conflict (task_id, occurrence_date) do nothing;   -- already ticked → no-op

select count(*) from public.task_completions
where task_id = 'a0000000-0000-0000-0000-000000000004';
```

| count |
| ----- |
| 2     |

It's still 2: the 25th and the 26th. `completeOccurrence` in
`src/lib/data/completions.ts` does the same thing through `.upsert(…, { onConflict: "task_id,occurrence_date" })`.

### "Which routines are done today?" (a LEFT JOIN)

```sql
select t.title, (c.id is not null) as done_today
from public.tasks t
left join public.task_completions c
  on c.task_id = t.id and c.occurrence_date = '2026-09-26'
where t.user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  and t.repeats <> 'none';
```

| title         | done_today |
| ------------- | ---------- |
| Meditate      | true       |
| Weekly review | false      |

A plain `join` would drop "Weekly review", because it has no matching tick. A
`left join` keeps every row from the left table and fills in nulls where
there's no match.

---

## 7. `notes`

**What it is for:** free-form markdown notes on the Notes page. They aren't
linked to tasks.

| Column                      | Type        | Rule                             | Meaning                                   |
| --------------------------- | ----------- | -------------------------------- | ----------------------------------------- |
| `id`                        | uuid        | PK                               |                                           |
| `user_id`                   | uuid        | default `auth.uid()`             | Owner                                     |
| `title`                     | text        | not null, default `''`           | Blank is allowed: a new note starts empty |
| `content_md`                | text        | not null, default `''`           | Body (edited as plain text in the app)    |
| `created_at` / `updated_at` | timestamptz | trigger keeps `updated_at` fresh | The list is sorted by `updated_at desc`   |

Unlike `tasks.title`, a note's title **may be blank**. The app creates the
note first (`insert into notes default values`, which is `createNote()` in the
code) and autosaves as you type.

**Search** (the Ctrl K palette) uses `ilike`, a case-insensitive pattern match.
`%` means "any text":

```sql
select title from public.notes
where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  and (title ilike '%bank%' or content_md ilike '%bank%');
```

| title         |
| ------------- |
| Tax documents |

A pattern that _starts_ with `%` can't use a normal index, so Postgres reads
every row. That's fine for a few hundred notes. For thousands you'd add a
trigram index (`create extension pg_trgm` plus a GIN index), and the query
stays the same.

---

## 8. Indexes

Without an index, finding "Alice's blocks this week" means reading every
row in `scheduled_blocks`. An index is a sorted copy of some columns that
points back at the rows. It works like the index at the back of a book.

| Index                               | Columns                      | Serves                                                 |
| ----------------------------------- | ---------------------------- | ------------------------------------------------------ |
| `scheduled_blocks_user_start_idx`   | `(user_id, start_at)`        | Calendar week or month                                 |
| `scheduled_blocks_task_idx`         | `(task_id)`                  | A task's slots (task sheet); finding blocks to cascade |
| `task_completions_user_date_idx`    | `(user_id, occurrence_date)` | Routine ticks for a date range                         |
| `notes_user_updated_idx`            | `(user_id, updated_at desc)` | Notes list, newest first                               |
| _(automatic)_ every PK and `unique` |                              | Lookups by `id`; the "one tick per day" check          |

`tasks` has no index beyond its primary key and `unique (id, user_id)`. The
app loads all of a user's tasks at once and sorts them into quadrants in the
browser, so an index on `quadrant` or `deadline` would never be used.

**Foreign keys don't index themselves.** Postgres creates indexes for primary
keys and `unique` constraints, but **not** for foreign-key columns. That's
why `scheduled_blocks (task_id)` has its own index: without it, every task
delete would read the whole blocks table to find what to cascade to.
`task_completions.task_id` doesn't need one, because its
`unique (task_id, occurrence_date)` index already starts with `task_id`.

**Column order matters.** An index on `(user_id, start_at)` is like a phone
book sorted by last name, then first name. It helps `where user_id = …` and
`where user_id = … and start_at >= …`. It does _not_ help
`where start_at >= …` on its own, just as a phone book can't quickly find
everyone called "Sam". Most indexes here start with `user_id` because RLS adds
`user_id = …` to every query.

**Checking whether an index is used:** put `explain` in front of a query.

```sql
explain select * from public.scheduled_blocks
where user_id = 'aaaaaaaa-0000-0000-0000-000000000001' and start_at >= '2026-09-28';
```

On the sample data the plan starts with
`Index Scan using scheduled_blocks_user_start_idx on scheduled_blocks`. On a
tiny table that has been analysed, though, Postgres often chooses `Seq Scan`
(read everything) even when an index exists. Reading 10 rows directly is faster than looking them up in an
index first. Indexes pay off as tables grow.

---

## 9. Triggers

A trigger is a function Postgres runs by itself when something happens to a
row. There are two jobs here that the app never has to remember.

### `updated_at`

```sql
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();   -- `new` = the row as it is about to be saved
  return new;
end;
$$;

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();
```

The same trigger is on `scheduled_blocks` and `notes`, so every `update` on
those three tables stamps the current time, whether or not the app remembered
to. Test it:

```sql
update public.tasks set quadrant = 2 where id = 'a0000000-0000-0000-0000-000000000003'
returning updated_at > created_at as updated_at_moved;
```

| updated_at_moved |
| ---------------- |
| true             |

`before update` lets the function change the row before it's written.
`after update` triggers can only react to the change, which is exactly what
the next one does.

### Ending a series when its task is done

```sql
create function public.end_series_when_done() returns trigger language plpgsql as $$
begin
  update public.scheduled_blocks
     set repeat_until = now()
   where task_id = new.id
     and recurrence <> 'none'
     and repeat_until is null;       -- a series that already ended keeps its end
  return null;
end;
$$;

create trigger tasks_end_series_when_done
  after update of status on public.tasks
  for each row
  when (new.status = 'done' and old.status is distinct from 'done')
  execute function public.end_series_when_done();
```

Two details make it fire only when it should:

- **`after update of status`** only fires when the statement sets `status`.
  Renaming a task doesn't touch its series.
- **`when (…)`** narrows that to "just became done". Saving a task that was
  already done does nothing.

Because this lives in the database, every client and every import follows the
same rule. Watch it: Alice ends "Meditate", then renames it.

```sql
update public.tasks set status = 'done' where id = 'a0000000-0000-0000-0000-000000000004';
update public.tasks set title = 'Meditate (old)' where id = 'a0000000-0000-0000-0000-000000000004';

select b.recurrence,
       b.repeat_until is not null     as ended,
       b.repeat_until = b.updated_at  as block_stamped_too,
       t.updated_at > b.repeat_until  as task_changed_since
from public.scheduled_blocks b
join public.tasks t on t.id = b.task_id
where b.task_id = 'a0000000-0000-0000-0000-000000000004';
```

| recurrence | ended | block_stamped_too | task_changed_since |
| ---------- | ----- | ----------------- | ------------------ |
| daily      | true  | true              | true               |

- `ended`: the first update ended the series.
- `block_stamped_too`: the trigger's own `update` on the block fired the
  block's `updated_at` trigger in the same transaction, so both hold the same
  moment.
- `task_changed_since`: the task changed after its series ended, and the end
  didn't move. (Before `repeat_until` existed, the app ended a series at the
  task's `updated_at`, so an edit like this brought occurrences back; fixed in
  v1.2.)

---

## 10. Row Level Security (RLS)

This is the most important section for a Supabase app.

**The problem:** the browser connects to the database with a _public_ key,
and anyone can read that key from the page source. So what stops Bob from
running `select * from tasks` and seeing Alice's tasks?

**The answer:** RLS. When it's enabled on a table, **every query is filtered by
that table's policies**. With no policies, nothing gets through.

Every table has one policy, called `"own rows"`:

```sql
alter table public.tasks enable row level security;

create policy "own rows" on public.tasks for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
```

- **`auth.uid()`** is the signed-in user's ID. Supabase reads it from the
  login token on each request.
- **`for all`** covers `select`, `insert`, `update` and `delete` in one
  policy.
- **`to authenticated`** means it only applies to signed-in requests. A
  signed-out visitor (the `anon` role) matches no policy, so sees nothing.
- **`using (…)`** decides which _existing_ rows you can see, update, or delete.
  Rows that fail it simply don't exist for you.
- **`with check (…)`** decides whether a _new or changed_ row may be saved.
  Failing it is an error. On an `update` both apply: `using` stops you
  editing someone else's row, and `with check` stops you giving your own row
  away by setting its `user_id` to someone else.
- **`(select auth.uid())`** instead of plain `auth.uid()`: wrapped in a
  subquery, Postgres works the ID out once per query instead of once for
  every row it checks. At this app's size you won't notice, but it's
  Supabase's own advice and a good habit.

### Watch it work: be Bob for a moment

The SQL editor runs as the admin role, which skips RLS. This block pretends to
be Bob, the way the app would, and `rollback` undoes everything afterwards:

```sql
begin;
set local role authenticated;                                           -- the role app users get
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', true);  -- "I am Bob"

select title from public.tasks;
update public.tasks set title = 'hacked' where id = 'a0000000-0000-0000-0000-000000000001';
insert into public.tasks (title) values ('Bob''s new task') returning user_id;
insert into public.tasks (user_id, title) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Planted in Alice''s list');

rollback;
```

| Statement                           | Result                                                  | Why                                                 |
| ----------------------------------- | ------------------------------------------------------- | --------------------------------------------------- |
| `select title from tasks`           | Only **"Bob's secret plan"**                            | `using` hides Alice's five tasks                    |
| `update … 'hacked'` on Alice's task | **0 rows updated**, no error                            | Bob can't see the row, so there's nothing to update |
| `insert (title)`                    | Works; `user_id` = Bob                                  | `default auth.uid()` fills in the owner             |
| `insert (user_id = Alice, …)`       | **Error:** _new row violates row-level security policy_ | `with check` fails                                  |

This is why the app's data functions never filter by `user_id`. The database
already does it for them.

### Ownership across tables

A policy only looks at the row's own `user_id`. So could Bob book a slot, in
his own name, on Alice's task? The composite foreign key from
[section 5](#a-block-belongs-to-its-tasks-owner) says no:

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-0000-0000-000000000002', true);  -- "I am Bob"

insert into public.scheduled_blocks (task_id, start_at, end_at)
values ('a0000000-0000-0000-0000-000000000001', '2026-09-29 09:00+00', '2026-09-29 10:00+00');

rollback;
```

**Error:** _insert or update on table "scheduled_blocks" violates foreign key
constraint "scheduled_blocks_task_owner_fkey"_. The block's `user_id` is Bob,
the task's is Alice, so the pair doesn't exist in `tasks`. `task_completions`
has the same protection.

> ⚠️ The **`service_role` key** skips RLS entirely, just like the SQL editor
> does. It must never go in the app or the repo.

---

## 11. Realtime

```sql
alter publication supabase_realtime add table public.tasks;
```

A _publication_ is Postgres's list of tables whose changes get broadcast.
Supabase Realtime listens to it and pushes each insert, update, and delete to
connected browsers. When you move a task on your laptop, your phone hears about
it and refreshes within a second or two. RLS still applies: each browser only
receives rows its user is allowed to see.

Published tables: all four, `tasks`, `scheduled_blocks`, `task_completions`
and `notes`.

Publishing is only half of it; a page must also subscribe. The app listens to
all four tables on every signed-in page (`src/lib/hooks/use-realtime-sync.ts`,
mounted in the app shell).

---

## 12. Restoring a backup: `import_backup`

**Import JSON** on the Dashboard hands the whole backup file to one database
function:

```ts
client.rpc("import_backup", { payload }); // src/lib/data/export.ts
```

A function call runs as **one transaction**, so the restore is all or
nothing: if any row is invalid, nothing is written. The rules
([SPEC §10](../SPEC.md#10-export-and-import)):

- **Add, never overwrite.** Each insert ends in `on conflict do nothing`, so a
  row whose `id` already exists is skipped. Importing the same file twice
  adds nothing the second time.
- **Everything goes to you.** `user_id` isn't read from the file; the column
  default (`auth.uid()`) fills it in.
- **Slots and ticks need their task.** They're joined to `tasks`, and RLS
  only lets the function see _your_ tasks, so a slot for someone else's task
  is skipped.
- **Old files still work.** A version 1 file's `'archived'` becomes `'done'`,
  and its `type` and tags are ignored.

It is `security invoker`: it runs with the caller's rights, so RLS applies
exactly as if the app had sent each row itself. Only signed-in users may call
it (`grant execute … to authenticated`).

Alice restores a small file. One task is already hers, one is new; one slot is
for the new task, the other for Bob's task:

```sql
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000001', true);  -- "I am Alice"

select public.import_backup('{
  "version": 2,
  "tasks": [
    {"id": "a0000000-0000-0000-0000-000000000001", "title": "Finish tax return (old copy)"},
    {"id": "a0000000-0000-0000-0000-000000000009", "title": "Book dentist", "quadrant": 2}
  ],
  "scheduled_blocks": [
    {"id": "d0000000-0000-0000-0000-000000000001", "task_id": "a0000000-0000-0000-0000-000000000009",
     "start_at": "2026-10-01 08:00+00", "end_at": "2026-10-01 08:30+00"},
    {"id": "d0000000-0000-0000-0000-000000000002", "task_id": "b0000000-0000-0000-0000-000000000001",
     "start_at": "2026-10-01 09:00+00", "end_at": "2026-10-01 10:00+00"}
  ]
}') as result;

select title from public.tasks where id = 'a0000000-0000-0000-0000-000000000001';

rollback;
```

| result                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `{"notes": {"added": 0, "skipped": 0}, "tasks": {"added": 1, "skipped": 1}, "scheduled_blocks": {"added": 1, "skipped": 1}, "task_completions": {"added": 0, "skipped": 0}}` |

| title             |
| ----------------- |
| Finish tax return |

The existing task kept its title; the old copy in the file was skipped. The
app turns the counts into "Added 1 task and 1 slot. 2 items were already here
or had no matching task."

### The guest demo uses it too

"Try the demo" ([SPEC §11](../SPEC.md#11-accounts-devices-sync)) signs a
visitor in as an **anonymous** Supabase user: a real row in `auth.users`
with `is_anonymous = true` and no email. The sample workspace is a backup
built in `src/lib/demo.ts` and loaded with `import_backup`, so nothing about
the tables or RLS changes: a guest is just another user.

Guests are deleted 7 days after they start by `purge_stale_guests()`
(migration 0007), which the daily cron calls. Unlike `import_backup` it is
**`security definer`**: it runs with the rights of its owner, not the
caller's, because only the owner may delete from `auth.users`. That makes it
powerful, so it is written to be harmless whoever calls it: it takes no
arguments, it only deletes anonymous users older than 7 days (never a real
account), at most 1,000 a call, and `set search_path = ''` stops a caller
from slipping in their own `auth.users`. Their tasks, slots, ticks and notes
go too, through `on delete cascade`.

```sql
insert into auth.users (id, is_anonymous, created_at) values
  ('c0000000-0000-0000-0000-000000000001', true, now() - interval '8 days'),  -- guest, 8 days old
  ('c0000000-0000-0000-0000-000000000002', true, now() - interval '1 day');   -- guest, 1 day old

select public.purge_stale_guests() as removed;
```

| removed |
| ------- |
| 1       |

Alice and Bob (real accounts) and yesterday's guest are still there.

---

## 13. Try to break it

Each of these is refused by the database itself, whatever the app does. The
error messages are the real ones:

| Attempt                                             | Error                                                                | Rule that stopped it                 |
| --------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------ |
| Task titled `'   '`                                 | violates check constraint `tasks_title_check`                        | `length(trim(title)) > 0`            |
| `quadrant = 7`                                      | violates check constraint `tasks_quadrant_check`                     | `between 0 and 4`                    |
| `status = 'archived'`                               | invalid input value for enum `task_status`                           | Enum only allows 3 words             |
| `repeats = 'monthly'`                               | invalid input value for enum `recurrence_rule`                       | Enum only allows 3 words             |
| Block ending before it starts                       | violates check constraint `scheduled_blocks_check`                   | `end_at > start_at`                  |
| One-off block with a `repeat_until`                 | violates check constraint `repeat_until_only_on_series`              | Only a series can end                |
| Ticking a routine twice on one day (plain insert)   | duplicate key … `task_completions_task_id_occurrence_date_key`       | `unique (task_id, occurrence_date)`  |
| Block for a task ID that doesn't exist              | violates foreign key constraint `scheduled_blocks_task_owner_fkey`   | FK                                   |
| Alice's tick on Bob's task (admin role, no RLS)     | violates foreign key constraint `task_completions_task_owner_fkey`   | Composite FK: owner must match       |
| Task inserted from the SQL editor without `user_id` | null value in column `user_id` of relation `tasks` violates not-null | `auth.uid()` is null outside the app |

**Why enforce rules in the database when the app already validates?** Because
the database is the last line of defense. The app might have a bug, a second
client might be written later, or someone might edit data by hand. Rules in
the schema hold in every case.

**How Postgres names constraints:** an unnamed rule gets an automatic name
(`tasks_title_check`, `task_completions_task_id_occurrence_date_key`). Naming
it yourself (`constraint repeat_until_only_on_series check …`) makes the error
easier to read.

---

## 14. Known weaknesses and how to fix them

The schema is solid for a single-user app. What the app does with it, and what
it can't do, is in [`SPEC.md`](../SPEC.md).

### Fixed in migration 0005

Earlier versions of this guide listed four database gaps. Migration
`0005_series_end_and_integrity.sql` fixed all of them:

| Was                                                | Now                                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| A block or tick could point at another user's task | Composite foreign keys ([section 5](#a-block-belongs-to-its-tasks-owner))                   |
| No index on `scheduled_blocks.task_id`             | `scheduled_blocks_task_idx` ([section 8](#8-indexes))                                       |
| Policies called `auth.uid()` once per row          | One policy per table using `(select auth.uid())` ([section 10](#10-row-level-security-rls)) |
| `scheduled_blocks` had no `updated_at`             | Column plus trigger ([section 9](#9-triggers))                                              |

The composite foreign keys can only be added if every existing block and tick
already belongs to its task's owner, so 0005 checks first and stops with a
message pointing here if any don't. This finds the rows to fix or delete:

```sql
select 'block' as kind, b.id from public.scheduled_blocks b join public.tasks t on t.id = b.task_id where b.user_id <> t.user_id
union all
select 'tick', c.id from public.task_completions c join public.tasks t on t.id = c.task_id where c.user_id <> t.user_id;
```

On a database built from `schema.sql` it returns no rows, and it can't
return any: the foreign keys forbid such rows.

### Still open

These remain. They make good exercises, and every snippet below was tested.
**None of this has been applied to the real project.** To apply a fix for
real, add it as a new migration (`supabase/migrations/0007_….sql`).

#### 1. Ticks aren't limited to routines

Nothing stops a `task_completions` row for a one-off task
(`repeats = 'none'`). The app never writes one, but the database would accept
it. A `check` constraint can't look at another table, so a real fix would be
a trigger. To find any such rows:

```sql
select c.id, t.title
from public.task_completions c
join public.tasks t on t.id = c.task_id
where t.repeats = 'none';
```

On the sample data this returns no rows.

#### 2. Text has no length limit

`title`, `notes_md` and `content_md` accept any amount of text, and the app's
inputs don't limit it either, so one row could hold megabytes. A generous cap
is one line per column:

```sql
alter table public.tasks add constraint tasks_title_length check (length(title) <= 500);
```

After that, a 501-character title fails with _violates check constraint
"tasks_title_length"_.

### About that generic "database-design" checklist

Some generic advice doesn't fit here, and it's worth knowing why:

- **"Add a `deleted_at` column for soft deletes."** Finished work isn't
  deleted: `status = 'done'` keeps it, findable and reopenable. **Delete** in
  the app is meant to be permanent (it asks first).
- **"Use `CREATE INDEX CONCURRENTLY`."** Supabase runs each migration inside a
  transaction, and `CONCURRENTLY` isn't allowed in one. It only matters for
  huge, busy tables anyway.
- **"Use `SERIAL` for internal IDs."** UUIDs let the browser refer to rows
  without a round trip, and they don't reveal how many rows exist.
- The checklist doesn't cover **RLS** at all, and for a Supabase app that's
  where the real risks are.

---

## 15. Practising without Supabase

`schema.sql` needs a few things Supabase provides. You can fake them on any
plain Postgres (a local install, Docker `postgres:16`, or
[PGlite](https://pglite.dev) in Node). Run this **before** `schema.sql`:

```sql
-- Minimal stand-in for Supabase
create schema auth;
create table auth.users (
  id uuid primary key, email text,
  is_anonymous boolean not null default false,
  created_at timestamptz not null default now());
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create publication supabase_realtime;
create role authenticated nologin;
grant usage on schema auth, public to authenticated;
grant execute on function auth.uid() to authenticated;
alter default privileges in schema public grant all on tables to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'alice@example.com'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'bob@example.com');
```

The order is: stub → `schema.sql` → the sample data in
[section 3](#3-sample-data-used-in-this-guide) → any example in this guide.
This is exactly how the examples here were tested. The database tests in
`supabase/tests/` use the same stand-in, but run the migrations instead of
`schema.sql`.

---

## 16. Handy inspection queries

Run these in the SQL editor to explore a live database:

```sql
-- Every column of every app table
select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;

-- Every RLS policy
select tablename, policyname, cmd, roles, qual as using_expr, with_check
from pg_policies where schemaname = 'public' order by tablename;

-- Every index
select tablename, indexname, indexdef
from pg_indexes where schemaname = 'public' order by tablename;

-- Every constraint (PK, FK, unique, check)
select conrelid::regclass as table_name, conname, pg_get_constraintdef(oid)
from pg_constraint where connamespace = 'public'::regnamespace
order by 1, 2;

-- Every trigger
select tgrelid::regclass as table_name, tgname, pg_get_triggerdef(oid)
from pg_trigger where not tgisinternal
order by 1, 2;

-- Row counts
select relname as table_name, n_live_tup as approx_rows
from pg_stat_user_tables order by relname;
```

# The Eisenhower Note Database: A Learning Guide

This guide walks through every table in the app's database: what each one is
for, its columns and rules, sample rows, and the queries the app runs against
it. Every SQL example here was run against [`schema.sql`](schema.sql), and the
results shown are the real output.

| File                        | What it is                                                                      |
| --------------------------- | ------------------------------------------------------------------------------- |
| [`../SPEC.md`](../SPEC.md)  | What the app _does_ with these tables, what it can't do, and its known problems |
| [`schema.sql`](schema.sql)  | The whole database in one commented script (migrations 0001–0004 combined)      |
| `supabase/migrations/*.sql` | The **source of truth**: what actually ran on the real project, in order        |
| `src/lib/data/*.ts`         | The only app code that reads or writes the database                             |
| `src/lib/data/types.ts`     | TypeScript shapes that mirror each table                                        |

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
8. [`tags` and `task_tags`](#8-tags-and-task_tags)
9. [Indexes](#9-indexes)
10. [The `updated_at` trigger](#10-the-updated_at-trigger)
11. [Row Level Security](#11-row-level-security-rls)
12. [Realtime](#12-realtime)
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
4. You finish it. Its `status` changes to `'done'`.

A **routine** such as "Meditate" is also a row in `tasks`, but with
`type = 'routine'`. It never becomes `done`. Instead, each day you tick it, one
row goes into **`task_completions`**.

**`notes`** stands on its own. **`tags`** and **`task_tags`** exist but no
screen uses them yet.

```mermaid
erDiagram
    AUTH_USERS ||--o{ TASKS : owns
    AUTH_USERS ||--o{ NOTES : owns
    AUTH_USERS ||--o{ TAGS : owns
    TASKS ||--o{ SCHEDULED_BLOCKS : "booked into"
    TASKS ||--o{ TASK_COMPLETIONS : "ticked on (routines)"
    TASKS ||--o{ TASK_TAGS : has
    TAGS  ||--o{ TASK_TAGS : "applied via"

    TASKS {
        uuid id PK
        uuid user_id FK
        text title
        text notes_md
        smallint quadrant "0 inbox, 1-4"
        task_status status
        date deadline
        smallint est_minutes
        text type "task | routine"
        recurrence_rule repeats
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
        timestamptz created_at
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
    TAGS {
        uuid id PK
        uuid user_id FK
        text name
        text color
    }
    TASK_TAGS {
        uuid task_id PK,FK
        uuid tag_id PK,FK
    }
```

`||--o{` reads as "one … to zero or more …". For example, one task can have
zero or more scheduled blocks.

---

## 2. Concepts you need first

| Concept                     | One-line meaning                                                                                            | Where it shows up here                                   |
| --------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **Primary key (PK)**        | The column that uniquely identifies a row                                                                   | `id` on every table; `(task_id, tag_id)` on `task_tags`  |
| **UUID**                    | A random 128-bit ID such as `a0000000-…-0001`. It can be created anywhere without asking the database first | `default gen_random_uuid()`                              |
| **Foreign key (FK)**        | "This value must exist in that other table"                                                                 | `scheduled_blocks.task_id → tasks.id`                    |
| **`on delete cascade`**     | When the parent row is deleted, delete the child rows too                                                   | Deleting a task deletes its blocks and ticks             |
| **`check` constraint**      | A yes/no rule every row must pass                                                                           | `quadrant between 0 and 4`                               |
| **`unique` constraint**     | No two rows may share this value (or combination of values)                                                 | One tick per routine per day                             |
| **Enum**                    | A type that only allows a fixed list of words                                                               | `task_status`: `open`, `in_progress`, `done`, `archived` |
| **`default`**               | The value Postgres fills in when you leave the column out                                                   | `status` defaults to `'open'`                            |
| **`null`**                  | "No value". `not null` forbids it                                                                           | `deadline` may be null; `title` may not                  |
| **Index**                   | A sorted lookup structure that makes searches fast                                                          | [Section 9](#9-indexes)                                  |
| **Trigger**                 | A function Postgres runs by itself when a row changes                                                       | [Section 10](#10-the-updated_at-trigger)                 |
| **RLS**                     | Row Level Security: per-row rules about who can see or change what                                          | [Section 11](#11-row-level-security-rls)                 |
| **`date` vs `timestamptz`** | `date` is a calendar day. `timestamptz` is an exact moment, stored in UTC                                   | `deadline` is a date; `start_at` is a timestamptz        |

**Normalization** in one sentence: store each fact in exactly one place. The
task's title lives only in `tasks`. A block stores `task_id` and gets the title
by _joining_, so renaming the task never leaves a stale copy behind.

---

## 3. Sample data used in this guide

There are two users. **Alice** (`aaaaaaaa-…-0001`) has tasks, routines, a
note, and a tag. **Bob** (`bbbbbbbb-…-0002`) has one task; he's there to show
that users can't see each other's data.

In the Supabase SQL editor you run as the `postgres` admin role. That role
skips RLS, and `auth.uid()` is null there, so the examples set `user_id`
explicitly. The app never sends `user_id`; Postgres fills it in (see
[section 11](#11-row-level-security-rls)).

> **On a real Supabase project,** first create two users under
> **Authentication → Users → Add user**. Then replace the two user IDs below
> with theirs, because `user_id` must point at a real row in `auth.users`.

```sql
-- Alice: three tasks
insert into public.tasks (id, user_id, title, quadrant, deadline, est_minutes, position) values
  ('a0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Finish tax return', 1, '2026-09-30', 90, 1024),
  ('a0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', 'Plan Q4 goals',     2, null,         60, 2048),
  ('a0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001', 'Reply to landlord', 0, null,       null, 3072);

-- Alice: two routines
insert into public.tasks (id, user_id, title, quadrant, type, repeats, position) values
  ('a0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', 'Meditate',      2, 'routine', 'daily',  4096),
  ('a0000000-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-000000000001', 'Weekly review', 2, 'routine', 'weekly', 5120);

-- Alice: a one-off slot and a daily series
insert into public.scheduled_blocks (task_id, user_id, start_at, end_at, recurrence) values
  ('a0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-09-28 09:00+00', '2026-09-28 10:00+00', 'none'),
  ('a0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-09-21 07:00+00', '2026-09-21 07:15+00', 'daily');

-- Alice meditated on the 25th and 26th
insert into public.task_completions (task_id, user_id, occurrence_date) values
  ('a0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-09-25'),
  ('a0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-000000000001', '2026-09-26');

-- Alice: a note, a tag, and the tag applied to the tax task
insert into public.notes (user_id, title, content_md) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Tax documents', E'- [ ] payslips\n- [x] bank statement');
insert into public.tags (id, user_id, name, color) values
  ('c0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'money', '#d33');
insert into public.task_tags (task_id, tag_id) values
  ('a0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001');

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
routines. It is the center of the schema; almost every other table points at
it.

### Columns

| Column                      | Type               | Rule / default                                    | Meaning                                                                       |
| --------------------------- | ------------------ | ------------------------------------------------- | ----------------------------------------------------------------------------- |
| `id`                        | uuid               | PK, random                                        | The task's identity                                                           |
| `user_id`                   | uuid               | not null, default `auth.uid()`, FK → `auth.users` | Owner                                                                         |
| `title`                     | text               | not null, not blank                               | What the card says                                                            |
| `notes_md`                  | text               | nullable                                          | Markdown body shown in the task sheet (it can hold checklists)                |
| `quadrant`                  | smallint           | 0–4, default 0                                    | **0 = Inbox**, 1 = Do, 2 = Schedule, 3 = Delegate, 4 = Delete                 |
| `status`                    | `task_status` enum | default `'open'`                                  | `open` → `in_progress` → `done`; `archived` hides it everywhere except export |
| `deadline`                  | date               | nullable                                          | Due day (no time of day)                                                      |
| `est_minutes`               | smallint           | null or > 0                                       | Time estimate; the schedule picker uses it as the default length              |
| `type`                      | text               | `'task'` or `'routine'`                           | See below                                                                     |
| `repeats`                   | `recurrence_rule`  | default `'none'`                                  | How often a routine repeats                                                   |
| `position`                  | float8             | default 0                                         | Manual order inside a quadrant (drag to reorder)                              |
| `created_at` / `updated_at` | timestamptz        | `now()`; trigger keeps `updated_at` fresh         | Bookkeeping                                                                   |

**Rule that spans two columns:** `routines_must_repeat` says
`type = 'task' or repeats <> 'none'`. A routine that never repeats would make no
sense, so the database refuses it.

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
  and type = 'task'
order by quadrant, position;
```

| quadrant | title             | status | position |
| -------- | ----------------- | ------ | -------- |
| 0        | Reply to landlord | open   | 3072     |
| 1        | Finish tax return | open   | 1024     |
| 2        | Plan Q4 goals     | open   | 2048     |

(The app actually loads every non-archived task in one query and does this
split in the browser; the SQL shows the same rule.)

**Dashboard, "Due & overdue":** anything overdue, plus anything due today
or in the next 6 days, that isn't finished. Subtracting two `date`s gives a
number of days.

```sql
select title, deadline, deadline - date '2026-09-26' as days_left
from public.tasks
where user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
  and deadline < date '2026-09-26' + 7
  and status not in ('done', 'archived')
order by deadline;
```

| title             | deadline   | days_left |
| ----------------- | ---------- | --------- |
| Finish tax return | 2026-09-30 | 4         |

**How many tasks are in each quadrant** (`group by` + `count`):

```sql
select quadrant, count(*)
from public.tasks
where user_id = 'aaaaaaaa-0000-0000-0000-000000000001' and status <> 'archived'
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
  .neq("status", "archived")
  .order("position")
  .order("created_at");
```

becomes roughly:

```sql
select * from tasks
where status <> 'archived'           -- .neq
order by position, created_at;       -- .order
-- …plus "and user_id = auth.uid()", added silently by RLS
```

Notice that the app **never filters by `user_id`**. RLS adds that filter for
it. See [section 11](#11-row-level-security-rls).

### Worth knowing

- **`deadline` is a `date`, not a timestamp.** "Due on the 30th" has no time
  of day and no time zone. The app builds dates from the user's _local_
  calendar. Using `toISOString()` in JavaScript would be a bug: it converts to
  UTC, which can be a different day.
- **`archived` is the app's "soft delete".** The row stays, but the app
  never loads it again: only export sees it (see
  [SPEC problem 1](../SPEC.md#12-known-problems)). Real deletion (`delete from tasks`) also removes the
  task's blocks and ticks, because of the cascades.
- **`updated_at` also marks when a task was finished.** When a task with a
  _recurring_ block is marked done or archived, the calendar stops repeating
  that block at the task's `updated_at` (`src/lib/calendar.ts`, `expandBlocks`).
  A side effect: editing a finished task later (say, fixing a typo) moves
  `updated_at` forward. Any occurrences between the old and new times then
  reappear on the calendar. A dedicated `completed_at` column would avoid this.
  For **archived** tasks it doesn't even get that far: the calendar never
  loads them, so their series never stop (SPEC problems 1 and 2).

---

## 5. `scheduled_blocks`

**What it is for:** committing a task to a time slot. These are the yellow
slots on the Calendar page. One task can have many blocks.

### Columns

| Column                | Type              | Rule                     | Meaning                                                        |
| --------------------- | ----------------- | ------------------------ | -------------------------------------------------------------- |
| `id`                  | uuid              | PK                       | The block's identity                                           |
| `task_id`             | uuid              | FK → `tasks.id`, cascade | The task this slot is for                                      |
| `user_id`             | uuid              | default `auth.uid()`     | Owner (copied here so RLS and indexes don't need a join)       |
| `start_at` / `end_at` | timestamptz       | `end_at > start_at`      | The exact moments the slot starts and ends                     |
| `recurrence`          | `recurrence_rule` | default `'none'`         | `daily` / `weekly` makes this one row stand for a whole series |
| `created_at`          | timestamptz       | `now()`                  | Bookkeeping                                                    |

### One row, many occurrences

A daily block starting 2026-09-21 07:00 is **one row**. The database doesn't
store Tuesday's, Wednesday's, and later occurrences. The browser works them
out from `start_at` and `recurrence` (`src/lib/calendar.ts`, `expandBlocks`).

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

### Cascade in action

```sql
delete from public.tasks where id = 'a0000000-0000-0000-0000-000000000002';  -- "Plan Q4 goals"
select count(*) from public.scheduled_blocks
where task_id = 'a0000000-0000-0000-0000-000000000002';
```

| count |
| ----- |
| 0     |

The block went with the task. The reverse isn't true: "unlink" in the app
(`unlinkBlock`) deletes only the block and keeps the task.

### Worth knowing

- **Why does `timestamptz` show `+00`?** Postgres stores the moment in UTC and
  displays it in the session's time zone. The browser converts it to your
  local time. Always send times with an offset (`'…09:00+07'`) or from
  `Date.toISOString()`, never as bare local strings.
- **Recurrence is stored in two places.** There's `tasks.repeats` (the
  routine's cadence) and `scheduled_blocks.recurrence` (the slot's cadence).
  The schedule picker pre-fills one from the other, but nothing forces them to
  match. A weekly routine could end up with a daily slot.

---

## 6. `task_completions`

**What it is for:** the tick log for routines. "Did Alice meditate on
2026-09-26?" becomes "does a row exist for that routine and that day?".

### Columns

| Column            | Type        | Rule                               | Meaning                     |
| ----------------- | ----------- | ---------------------------------- | --------------------------- |
| `id`              | uuid        | PK                                 | Row identity                |
| `task_id`         | uuid        | FK → `tasks.id`, cascade           | Which routine               |
| `user_id`         | uuid        | default `auth.uid()`               | Owner                       |
| `occurrence_date` | date        | **unique together with `task_id`** | Which local day it was done |
| `created_at`      | timestamptz | `now()`                            | When the tick was made      |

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
  and t.type = 'routine';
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

## 8. `tags` and `task_tags`

**What they are for:** labels such as "money" or "work". One task can have many
tags, and one tag can be on many tasks. That's a **many-to-many** relationship,
and it always needs a third table, a _join table_: `task_tags`.

No screen uses tags yet (see `src/lib/data/tags.ts`). `tags` rows are
included in the JSON export, but `task_tags` rows are **not**, so which task
has which tag is lost in an export/import round trip (the overhaul drops tags entirely).

### `tags`

| Column    | Type | Rule                                                     |
| --------- | ---- | -------------------------------------------------------- |
| `id`      | uuid | PK                                                       |
| `user_id` | uuid | default `auth.uid()`                                     |
| `name`    | text | not blank; **unique per user**: `unique (user_id, name)` |
| `color`   | text | nullable                                                 |

Because uniqueness is on `(user_id, name)` rather than `name` alone, Alice and
Bob can each have a "money" tag. Alice can't have two.

### `task_tags`

| Column    | Type | Rule                         |
| --------- | ---- | ---------------------------- |
| `task_id` | uuid | FK → `tasks.id`, cascade     |
| `tag_id`  | uuid | FK → `tags.id`, cascade      |
|           |      | **PK = `(task_id, tag_id)`** |

There's no `id` column: the pair _is_ the identity, and it can't repeat. There's
also no `user_id`. The RLS policies look up ownership through the task (see
[section 11](#11-row-level-security-rls)).

**Tasks with their tags** (two joins across the bridge):

```sql
select t.title, g.name as tag
from public.tasks t
join public.task_tags tt on tt.task_id = t.id
join public.tags g      on g.id = tt.tag_id;
```

| title             | tag   |
| ----------------- | ----- |
| Finish tax return | money |

---

## 9. Indexes

Without an index, finding "Alice's tasks in quadrant 2" means reading every
row in `tasks`. An index is a sorted copy of some columns that points back at
the rows. It works like the index at the back of a book.

| Index                               | Columns                       | Serves                                        |
| ----------------------------------- | ----------------------------- | --------------------------------------------- |
| `tasks_user_quadrant_status_idx`    | `(user_id, quadrant, status)` | Nothing today (see below)                     |
| `tasks_user_deadline_idx`           | `(user_id, deadline)`         | Nothing today (see below)                     |
| `scheduled_blocks_user_start_idx`   | `(user_id, start_at)`         | Calendar week or month                        |
| `task_completions_user_date_idx`    | `(user_id, occurrence_date)`  | Routine ticks for a date range                |
| `notes_user_updated_idx`            | `(user_id, updated_at desc)`  | Notes list, newest first                      |
| _(automatic)_ every PK and `unique` |                               | Lookups by `id`; the "one tick per day" check |

The two `tasks` indexes were designed for per-quadrant and per-deadline
queries, but the app loads all of a user's tasks at once and filters in the
browser, so no query uses them. They are cheap to keep and would matter if
those queries moved to the database.

**Column order matters.** An index on `(user_id, quadrant, status)` is like a
phone book sorted by last name, then first name. It helps
`where user_id = …` and `where user_id = … and quadrant = …`. It does _not_
help `where quadrant = 2` on its own, just as a phone book can't quickly find
everyone called "Sam". Every index here starts with `user_id` because RLS adds
`user_id = …` to every query.

**Checking whether an index is used:** put `explain` in front of a query.

```sql
explain select * from public.scheduled_blocks where user_id = '…' and start_at >= '2026-09-28';
```

On a tiny table Postgres often chooses `Seq Scan` (read everything) even when
an index exists. Reading 10 rows directly is faster than looking them up in an
index first. Indexes pay off as tables grow.

---

## 10. The `updated_at` trigger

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

Every `update` on `tasks` or `notes` stamps the current time, whether or not
the app remembered to. Test it:

```sql
update public.tasks set quadrant = 2 where id = 'a0000000-0000-0000-0000-000000000003'
returning updated_at > created_at as updated_at_moved;
```

| updated_at_moved |
| ---------------- |
| true             |

`before update` lets the function change the row before it's written.
`after update` triggers can only react to the change.

---

## 11. Row Level Security (RLS)

This is the most important section for a Supabase app.

**The problem:** the browser connects to the database with a _public_ key,
and anyone can read that key from the page source. So what stops Bob from
running `select * from tasks` and seeing Alice's tasks?

**The answer:** RLS. When it's enabled on a table, **every query is filtered by
that table's policies**. With no policies, nothing gets through.

```sql
alter table public.tasks enable row level security;

create policy "tasks select own" on public.tasks
  for select using (user_id = auth.uid());
create policy "tasks insert own" on public.tasks
  for insert with check (user_id = auth.uid());
create policy "tasks update own" on public.tasks
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "tasks delete own" on public.tasks
  for delete using (user_id = auth.uid());
```

- **`auth.uid()`** is the signed-in user's ID. Supabase reads it from the
  login token on each request.
- **`using (…)`** decides which _existing_ rows you can see, update, or delete.
  Rows that fail it simply don't exist for you.
- **`with check (…)`** decides whether a _new or changed_ row may be saved.
  Failing it is an error.

Note that `update` has both clauses. `using` stops you editing someone else's
row. `with check` stops you giving your own row away by setting its `user_id`
to someone else.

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

### The `task_tags` special case

`task_tags` has no `user_id` column, so its policies ask _"is the task
mine?"_ with a subquery:

```sql
create policy "task_tags insert own" on public.task_tags
  for insert with check (
    exists (select 1 from public.tasks t where t.id = task_id and t.user_id = auth.uid())
  );
```

When Bob tries to tag Alice's task, he gets _new row violates row-level
security policy for table "task_tags"_. The `scheduled_blocks` and
`task_completions` policies don't have this check. See
[weakness 1](#1-blocks-and-ticks-can-point-at-another-users-task) for what
that allows.

> ⚠️ The **`service_role` key** skips RLS entirely, just like the SQL editor
> does. It must never go in the app or the repo.

---

## 12. Realtime

```sql
alter publication supabase_realtime add table public.tasks;
```

A _publication_ is Postgres's list of tables whose changes get broadcast.
Supabase Realtime listens to it and pushes each insert, update, and delete to
connected browsers. When you move a task on your laptop, your phone hears about
it and refreshes within a second or two. RLS still applies: each browser only
receives rows its user is allowed to see.

Published tables: `tasks`, `scheduled_blocks`, `task_completions`, `notes`.
Tags aren't published, since nothing displays them yet.

Publishing is only half of it; a page must also subscribe. The app listens to
`tasks`, `scheduled_blocks` and `task_completions`, and only on the Matrix,
Triage and Dashboard pages (`src/lib/hooks/use-tasks-realtime.ts`). Nothing
listens to `notes`, so the Calendar and Notes pages update from other devices
only when they reload (SPEC problem 6).

---

## 13. Try to break it

Each of these is refused by the database itself, whatever the app does. The
error messages are the real ones:

| Attempt                                             | Error                                                           | Rule that stopped it                 |
| --------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------ |
| Task titled `'   '`                                 | violates check constraint `tasks_title_check`                   | `length(trim(title)) > 0`            |
| `quadrant = 7`                                      | violates check constraint `tasks_quadrant_check`                | `between 0 and 4`                    |
| `type = 'routine'` with no `repeats`                | violates check constraint `routines_must_repeat`                | Routines must repeat                 |
| `status = 'finished'`                               | invalid input value for enum `task_status`                      | Enum only allows 4 words             |
| Block ending before it starts                       | violates check constraint `scheduled_blocks_check`              | `end_at > start_at`                  |
| Ticking a routine twice on one day (plain insert)   | duplicate key … `task_completions_task_id_occurrence_date_key`  | `unique (task_id, occurrence_date)`  |
| Alice's second "money" tag                          | duplicate key … `tags_user_id_name_key`                         | `unique (user_id, name)`             |
| Bob's "money" tag                                   | ✅ **allowed**                                                  | Uniqueness is per user               |
| Block for a task ID that doesn't exist              | violates foreign key constraint `scheduled_blocks_task_id_fkey` | FK                                   |
| Task inserted from the SQL editor without `user_id` | null value in column `user_id` violates not-null                | `auth.uid()` is null outside the app |

**Why enforce rules in the database when the app already validates?** Because
the database is the last line of defense. The app might have a bug, a second
client might be written later, or someone might edit data by hand. Rules in
the schema hold in every case.

**How Postgres names constraints:** an unnamed rule gets an automatic name
(`tasks_title_check`, `tags_user_id_name_key`). Naming it yourself
(`constraint routines_must_repeat check …`) makes the error easier to read.

---

## 14. Known weaknesses and how to fix them

The schema is solid for a single-user app. These are the real gaps in the
database itself. Gaps in the app's _logic_ around it (archived tasks, where a
series ends, tags) are listed in
[SPEC known problems](../SPEC.md#12-known-problems), and the planned fixes in [`OVERHAUL_PLAN.md`](../OVERHAUL_PLAN.md). They make
good exercises, and every snippet below was tested. **None of this has been
applied to the real project.** To apply a fix for real, add it as a new
migration (`supabase/migrations/0005_….sql`).

### 1. Blocks and ticks can point at another user's task

The insert policy on `scheduled_blocks` only checks `user_id = auth.uid()`.
It doesn't check that `task_id` belongs to you, and foreign-key checks ignore
RLS. So with Bob signed in:

```sql
insert into public.scheduled_blocks (task_id, start_at, end_at)
values ('a0000000-0000-0000-0000-000000000001', '2026-09-29 09:00+00', '2026-09-29 10:00+00');
-- ✅ succeeds: Bob now owns a block that points at ALICE's task
```

Bob still can't _read_ Alice's task, and he'd need to know its random UUID. So
this is low-risk, but the data is now inconsistent: the block's owner and its
task's owner differ. `task_completions` has the same gap.

**Fix:** a _composite_ foreign key. It says the pair `(task_id, user_id)` must
exist together in `tasks`, so a block's owner must be the task's owner:

```sql
begin;
-- A composite FK needs a unique target. (id alone is already unique, so this always succeeds.)
alter table public.tasks
  add constraint tasks_id_user_id_key unique (id, user_id);

alter table public.scheduled_blocks
  drop constraint scheduled_blocks_task_id_fkey,
  add constraint scheduled_blocks_task_owner_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade;

alter table public.task_completions
  drop constraint task_completions_task_id_fkey,
  add constraint task_completions_task_owner_fkey
    foreign key (task_id, user_id) references public.tasks (id, user_id) on delete cascade;
commit;
```

After the fix, Bob's insert fails with _violates foreign key constraint
`scheduled_blocks_task_owner_fkey`_. Blocks on his own tasks still work, and
cascades still work.

If mismatched rows already exist, adding the constraint fails. Find them
first:

```sql
select 'block' as kind, b.id from public.scheduled_blocks b join public.tasks t on t.id = b.task_id where b.user_id <> t.user_id
union all
select 'tick', c.id from public.task_completions c join public.tasks t on t.id = c.task_id where c.user_id <> t.user_id;
```

### 2. Missing indexes on foreign-key columns

Postgres creates indexes for primary keys, but **not** for foreign-key
columns. `scheduled_blocks.task_id` is used by `listTaskBlocks` (the task
sheet), and by every task delete to find the blocks to cascade. `task_tags.tag_id`
is used when a tag is deleted.

```sql
create index scheduled_blocks_task_idx on public.scheduled_blocks (task_id);
create index task_tags_tag_idx        on public.task_tags (tag_id);
```

(`task_completions.task_id` is already covered: its `unique (task_id, occurrence_date)`
index starts with `task_id`.)

### 3. RLS calls `auth.uid()` once per row

`using (user_id = auth.uid())` can run the function once for every row it
checks. Wrapping it in a subquery lets Postgres run it once per query instead.
This is Supabase's own advice:

```sql
drop policy "tasks select own" on public.tasks;
create policy "tasks select own" on public.tasks
  for select using (user_id = (select auth.uid()));
-- …same pattern for every policy on every table
```

At this app's size you won't notice the difference, but it's a good habit.

### 4. `scheduled_blocks` has no `updated_at`

Blocks do get edited (`setBlockRecurrence`), but nothing records when:

```sql
alter table public.scheduled_blocks add column updated_at timestamptz not null default now();
create trigger scheduled_blocks_set_updated_at
  before update on public.scheduled_blocks
  for each row execute function public.set_updated_at();
```

### About that generic "database-design" checklist

Some generic advice doesn't fit here, and it's worth knowing why:

- **"Add a `deleted_at` column for soft deletes."** `status = 'archived'`
  already does this job.
- **"Use `CREATE INDEX CONCURRENTLY`."** Supabase runs each migration inside a
  transaction, and `CONCURRENTLY` isn't allowed in one. It only matters for
  huge, busy tables anyway.
- **"Use `SERIAL` for internal IDs."** UUIDs let the browser refer to rows
  without a round trip, and they don't reveal how many rows exist.
- The checklist doesn't cover **RLS** at all, and for a Supabase app that's
  where the real risks are.

---

## 15. Practising without Supabase

`schema.sql` needs three things Supabase provides. You can fake them on any
plain Postgres (a local install, Docker `postgres:16`, or
[PGlite](https://pglite.dev) in Node). Run this **before** `schema.sql`:

```sql
-- Minimal stand-in for Supabase
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create publication supabase_realtime;
create role authenticated nologin;
grant usage on schema auth, public to authenticated;
grant execute on function auth.uid() to authenticated;
alter default privileges in schema public grant all on tables to authenticated;

insert into auth.users values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'alice@example.com'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'bob@example.com');
```

The order is: stub → `schema.sql` → the sample data in
[section 3](#3-sample-data-used-in-this-guide) → any example in this guide.
This is exactly how the examples here were tested.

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
select tablename, policyname, cmd, qual as using_expr, with_check
from pg_policies where schemaname = 'public' order by tablename, cmd;

-- Every index
select tablename, indexname, indexdef
from pg_indexes where schemaname = 'public' order by tablename;

-- Every constraint (PK, FK, unique, check)
select conrelid::regclass as table_name, conname, pg_get_constraintdef(oid)
from pg_constraint where connamespace = 'public'::regnamespace
order by 1, 2;

-- Row counts
select relname as table_name, n_live_tup as approx_rows
from pg_stat_user_tables order by relname;
```

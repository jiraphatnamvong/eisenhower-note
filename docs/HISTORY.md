# History

How the app got to where it is. A record, not a plan: what the app does now
is in [`SPEC.md`](SPEC.md).

## Releases

| Version  | Date       | Summary                                                                                                                                                    |
| -------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **v1.0** | 2026-09-06 | One workspace: matrix, triage, calendar with drag-to-timebox, routines, markdown task notes, weekly review, export.                                        |
| **v1.1** | 2026-09-26 | Four pages (Matrix, Notes, Calendar, Dashboard), scheduling by picker, routines lane, manual reorder, forgot password, redesign.                           |
| **v1.2** | 2026-09-28 | Trust and a simpler model: series end dates, End routine instead of Archive, restore-only import, live sync that works, accurate calendar file, new icons. |
| **v1.3** | 2026-09-28 | Other quadrants make room while you drag a card in; link previews, favicon, robots.txt and sitemap; docs revamped.                                         |
| **v1.4** | 2026-10-11 | Pages show placeholder rows while their data loads instead of briefly claiming to be empty.                                                                |
| **v1.5** | 2026-12-14 | Behind the scenes: local Supabase for development and tests, security upgrades, a daily keep-alive so Supabase never pauses, screenshots, MIT license.     |
| **v1.6** | 2026-12-14 | Every package up to date (Next.js 16.5, React 19.3, ESLint 10) and the docs brought in line with today's setup.                                            |
| **v1.7** | 2026-12-17 | A public homepage for signed-out visitors and a one-click guest demo (also at /demo): a private sample workspace, no account, deleted after 7 days.        |
| **v1.8** | 2026-12-20 | Clear addresses: "/" is always the homepage, the workspace is /matrix, sign-up and each note get their own link; an expired session no longer gets stuck.  |
| **v1.9** | 2026-12-20 | Math in notes ($…$) with a Notes-page Preview, Thai text in its own font, panels that slide in properly, and a MISSED plate for slots that passed.         |

Live at https://eisenhower-note.vercel.app (Vercel + Supabase). Tags `v1.0` to `v1.9` are on GitHub (`jiraphatnamvong/eisenhower-note`, public, MIT license).

## v1.9 (2026-12-20)

No database changes (PRs #44 to #47). Planned from a research pass on fonts,
note content, panels, and task and time UX.

- **Math in notes (#47):** LaTeX in task notes and on the Notes page:
  `$…$` inline, `$$…$$` or a ` ```math ` block for display, set by
  KaTeX (loaded only for notes with math). Prices stay text ("$5 and $10").
  The Notes page gets an **Edit / Preview** toggle (it showed plain text
  before); rendered markdown gets ruled tables, code blocks, quotes, and
  links that open in a new tab.
- **Thai (#46):** Noto Sans Thai sits behind Archivo in every font stack, so
  Thai no longer falls back to whatever font each device has; in the caps
  voice it narrows to match Archivo Narrow. The note title and triage title
  get room for tone marks.
- **Panels (#45):** the task editor and the schedule picker slide in from
  their edge (right on desktop, bottom on phones) instead of fading in,
  keep their content while closing, wear a navy band header, and return
  focus to what opened them. The editor was only 75% wide on phones, which
  cut off the deadline's year.
- **Fixes (#44):** a checklist click could tick the wrong line when a code
  block in the note held `- [ ]`; a slot that passed unworked stayed on the
  yellow "committed" plate, and now shows a grey **MISSED** plate.

## v1.8 (2026-12-20)

No database changes (PRs #39 to #42).

- **Addresses (#40):** every URL now shows one page, whoever is signed in.
  `/` is always the homepage (static; signed in, its header offers **Open
  workspace**), and the Matrix moved to `/matrix`. "Create your account"
  is its own page, `/signup`, and each note has its own link,
  `/notes/<id>`. Old addresses redirect permanently (308): `/welcome` →
  `/`, `/review` → `/dashboard`, `/login?mode=sign-up` → `/signup`,
  `/notes?note=<id>` → `/notes/<id>`. The installed app opens on
  `/matrix` (its manifest `id` stays `/`). Rules and the full list:
  `SPEC.md` §12.
- **Stuck sessions (#40):** a session Supabase rejects (an expired or
  revoked token, or a deleted user such as a guest removed after 7 days)
  showed "Can't reach Supabase" on every visit. It now counts as signed
  out: the cookies are cleared and the visitor goes to `/login`.
- **Fixes:** saving a time in the schedule picker keeps you on the page
  you were on (#39); the logo on the sign-in pages leads to the homepage
  (#41).
- **Tests (#42):** the e2e port is set in one place (`E2E_PORT`, default
  3000), and the suite refuses to run against a server that isn't this
  app.

## v1.7 (2026-12-17)

For visitors who don't have an account yet (PRs #36 and #37).

- **Guest demo:** "Try the demo" (homepage, sign-in page, or the
  shareable `/demo` link) signs the visitor in as an anonymous Supabase
  user and loads a sample workspace on their own date and time zone. A
  "Guest demo" strip offers Create an account and Leave demo. Migration
  **0007** adds `purge_stale_guests()`; the daily keep-alive cron deletes
  guests older than 7 days. Production: 0007 applied and anonymous
  sign-ins switched on before the merge.
- **Homepage:** signed-out visitors to `/` see a product page (the proxy
  rewrites to `/welcome`, so the URL stays `/`): a sample Today board you
  can give a time to, the four quadrants, real app screenshots, features.
  Signed in, `/` is still the Matrix.
- **Fixes:** a scheduled time cell's accessible name now includes its
  visible time (WCAG 2.5.3); the app header fits 320px phones.

## v1.6 (2026-12-14)

Released the same day as v1.5; no database changes and nothing new for
users.

- **Packages:** Next.js 16.4.6 → 16.5.1 and React 19.2.8 → 19.3.1; ESLint
  9 → 10, PGlite 0.3 → 0.6, jest-dom 7 → 8, `cn` 0.2 → 0.5; Supabase,
  TanStack Query, Tailwind, Playwright 1.66 and the rest to their latest
  versions in range. `npm audit`: 0. `cn` gives the same output as before
  on all the app's class names. Not upgraded: TypeScript 7
  (`eslint-config-next` needs < 6.1) and `@types/node` 26.
- **Docs:** the WSL-era notes are gone (the repo has been on Windows since
  2026-09-30); the README says to run `npx playwright install chromium`
  after a Playwright upgrade, and lists `npm run db:status`.

## v1.5 (2026-12-14)

No database changes and nothing new for users: what the app does is the
same as v1.4.

- **Local Supabase (#29):** development and the e2e suite run on Supabase in
  Docker (`npm run db:start`) instead of a hosted project; the e2e suite
  refuses any URL that isn't local, since it creates and wipes accounts.
  The hosted dev project is no longer used.
- **Security upgrades (#30):** Next.js 16.3.4 → 16.4.6 and DOMPurify 3.5.1
  for the open Dependabot advisories, plus patch updates of indirect
  packages; `npm audit` reports 0.
- **Keep-alive (#33):** Supabase's Free plan pauses a project after about a
  week without database activity. A daily Vercel cron (`vercel.json`, 03:00
  UTC) calls `/api/keep-alive`, which needs `CRON_SECRET` and runs one cheap
  query. `robots.txt` now also disallows `/api/`.
- **README (#31, #32):** screenshots from a made-up demo account
  (`npm run screenshots`, local Supabase only) and the MIT license.

## v1.4 (2026-10-11)

No database changes.

- **Loading states:** the app shell used to appear first and each page
  showed its empty state (empty hints, 0 counts) until the data arrived, so
  for a moment it claimed there was nothing there. Now every board keeps
  its band and shows placeholder rows shaped like real rows while loading,
  on the Matrix, Calendar, Dashboard, Notes and Triage; empty messages
  appear only once the data is known to be empty. The placeholders wait
  150ms (a fast load never flashes them), then fade slowly; still under
  reduced motion. Screen readers hear "Loading…" once per page.
- **Fixes along the way:** a failed background refresh no longer replaces
  what is on screen with an error (Notes used to close the open note);
  Notes shows an error with Retry instead of "Loading notes…" forever;
  Triage no longer shows "Inbox zero" while its first load is paused;
  routines on the Dashboard and Calendar no longer flip from unticked to
  ticked as their check-offs arrive.
- **Tests:** a new `e2e/loading.spec.ts` holds the tasks request back and
  checks no board claims to be empty; the Dashboard timebox test no longer
  fails after 23:00 (it now schedules on an explicit date).

## v1.3 (2026-09-28)

Released the same day as v1.2; no database changes.

- **Fix:** dragging a card into another quadrant now makes room there while
  you drag (before, the target quadrant's cards stayed put and the card
  only appeared on drop). Esc puts everything back.
- **Roadmap retired:** the weekly Q2 focus line (planned as Phase 3) was
  dropped and Phase 2 (scheduling directly on the calendar: click an empty
  time to book it, drag slots to move or resize them, with undo) was
  postponed. With nothing in progress, `OVERHAUL_PLAN.md` was removed; see
  "Retired documents" below to read it.
- **Search and sharing:** a link-preview image (logo, name, tagline, the
  four quadrants), a real `favicon.ico` (it was still Next.js's default),
  page titles as "Page — Eisenhower Note", a clearer description,
  `robots.txt` and a sitemap (only the sign-in pages are public), and the
  navy browser bar colour.
- **Docs:** every document brought up to date; the release checklist moved
  to its own `RELEASING.md`; `.env.example` lays out the dev and production
  settings.

## v1.2 (2026-09-28)

The "trust and a simpler model" overhaul (Phase 1 of the roadmap then in
`OVERHAUL_PLAN.md`): all ten problems then listed in `SPEC.md` fixed.

- **Data you can trust:** a repeating slot stops at a stored end date when
  its task is marked done (editing it later no longer brings occurrences
  back); Remove future blocks keeps past occurrences; Reopen offers to
  resume a series from today.
- **Simpler model:** Archive is gone (routines have **End routine**;
  archived tasks became done); a routine is simply a task that repeats;
  unused tags removed; one access policy per table; slots and check-offs
  must belong to their task's owner.
- **Import restores without overwriting**, all or nothing, and reports
  what it added. Old (v1.1) backups still import.
- **Live sync works on every page.** It had never delivered in the
  browser: the realtime channel joined before the session loaded.
- **Smaller fixes:** next week's slot on the Matrix, calendar file with
  local times and series ends, late-night schedule picker, new icons and
  app colours.
- **Behind the scenes:** a dev Supabase project for tests (e2e no longer
  runs against production), database tests on PGlite, one migration
  runner (`npm run db:migrate:dev` / `:prod`), docs rewritten around
  `SPEC.md`.

Released in order: migration 0005 → deploy → migration 0006.

## v1.0 (2026-09-05 → 09-06)

Built in five milestones from a requirements document:

| Milestone        | Delivered                                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Walking skeleton | App shell, Supabase email auth, schema + row-level security (`0001_init.sql`), data module, task CRUD                      |
| Matrix           | Drag-and-drop (mouse, touch, keyboard), statuses, triage, Q1 overload warning, live sync                                   |
| Calendar         | Day/week/month grid, drag from the matrix onto the calendar, mobile picker, deadlines, move/resize/unlink, repeating slots |
| Routines         | Daily/weekly routines ticked off per day (`0002_routines.sql`); overlapping slots side by side; done/archived slot styles  |
| Notes & polish   | Markdown task notes with checklists, command palette, search, theme toggle, installable app, offline notice                |
| Review & export  | Weekly review (hours per quadrant, Q2 Focus Score, 8-week trend), JSON export + import, Markdown, ICS                      |

Release check: 62 e2e tests passing on desktop and phone viewports, axe
accessibility audit clean, Lighthouse 95/100/100/100.

## v1.0 → v1.1 (2026-09-09 → 09-26)

| Date       | Change                                                                                                                                                                                             | Why (where recorded)                                                                      |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 2026-09-09 | Forgot-password flow                                                                                                                                                                               | —                                                                                         |
| 2026-09-12 | Manual reorder inside a quadrant (`0003_task_position.sql`); scheduling a routine suggests its cadence                                                                                             | —                                                                                         |
| 2026-09-13 | Calendar shows all 24 hours; the Matrix shows a task's next slot                                                                                                                                   | The axis ran 06:00–22:00, so earlier and later slots didn't fit                           |
| 2026-09-18 | **Four pages.** Scheduling moved to a picker (no dragging onto the calendar; slots no longer move or resize). The Dashboard replaced the weekly review. Standalone notes added (`0004_notes.sql`). | The single workspace was cluttered; explicit times were clearer than dragging             |
| 2026-09-19 | Routines got their own lane and left triage                                                                                                                                                        | Routines are commitments, not priorities to sort                                          |
| 2026-09-26 | **Departure Board redesign** of every page; code reorganised by page                                                                                                                               | Replace the stock shadcn/indigo look (`DESIGN.md`); fixed clipped quadrants and drag bugs |
| 2026-09-26 | v1.1 released: 102 unit + 75 e2e tests passing on a production build                                                                                                                               | —                                                                                         |

## Database migrations

| File                                | Date       | Adds                                                                                                                              |
| ----------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `0001_init.sql`                     | 2026-09-05 | `tasks`, `scheduled_blocks`, `tags`, `task_tags`, RLS, realtime                                                                   |
| `0002_routines.sql`                 | 2026-09-06 | `tasks.type`, `tasks.repeats`, `task_completions`                                                                                 |
| `0003_task_position.sql`            | 2026-09-12 | `tasks.position`, filled in creation order                                                                                        |
| `0004_notes.sql`                    | 2026-09-18 | `notes`                                                                                                                           |
| `0005_series_end_and_integrity.sql` | 2026-09-28 | `scheduled_blocks.repeat_until` / `updated_at`, end-series trigger, archived → done, ownership foreign keys, one policy per table |
| `0006_simplify.sql`                 | 2026-09-28 | drop `tasks.type`, 'archived' status, tags, unused indexes; one-off blocks can't end; `import_backup()`                           |

All six are applied to production (0005 and 0006 with the v1.2 release,
2026-09-28) and recorded in `supabase_migrations.schema_migrations`.

## Retired documents

The original requirements document, milestone plan and wireframes are no
longer maintained. Their tags (`FR-M6`, `D12`, `ADR-002`, …) were removed
from the code on 2026-09-28; only the applied migrations 0001–0004 still
carry them. To look one up:

```bash
git show v1.1:docs/REQUIREMENTS.md        # FR-*, NFR-*, US-*, decisions D1–D13
git show v1.1:docs/ARCHITECTURE.md        # ADR-001…004, wireframes
git show v1.1:docs/IMPLEMENTATION_PLAN.md # milestone plan
git show v1.2:docs/OVERHAUL_PLAN.md       # the overhaul plan as released (steps 0–5 in detail)
# its last version (postponed Phase 2 design, not-planned list, decisions):
git show "$(git rev-list -n 1 HEAD -- docs/OVERHAUL_PLAN.md)^:docs/OVERHAUL_PLAN.md"
```

The migrations 0005 and 0006 mention `OVERHAUL_PLAN.md` in their comments;
the commands above show what they refer to.

## Environment notes

- Windows 11 since 2026-09-30 (before that, WSL with Node 24 via nvm), Node
  22 LTS. Docker Desktop runs the local Supabase.
- Supabase project `aslteupqdgszguqwdslx` (production). Email confirmation
  was turned **off** during development (2026-09-05); Site URL and redirect
  URLs point at the Vercel domain (see `SUPABASE_SETUP.md`). Since v1.5,
  development and e2e use the local Supabase in Docker, not a hosted
  project.

---
version: 1
slug: "src-app-app-page-tsx"
primary_target: "src/app/(app)/page.tsx"
related_targets:
  [
    "src/components/matrix",
    "src/components/task",
    "src/components/board",
    "src/components/app-shell",
  ]
---

## Scope

Matrix page (`/`) plus the shared app chrome (header, nav) and global tokens. Mode: Operate. Features, copy, and accessible names stay exactly as shipped (e2e suite is the behavioral spec).

Audience/job: one overwhelmed knowledge worker, all hours, desktop and phone. Capture into Inbox, sort into Q1–Q4, see which priorities have a time and which are still wishes, schedule, check off.

Known defects to fix in this pass: quadrants clipped into ~150px scroll boxes on desktop and hidden behind Routines on phone; drag scrolls the source quadrant under its own header; drag overlay is a tilted partial card; entrance animation (`fill-mode: both`) fights sortable transforms.

## Direction contract

THESIS: A priority is a departure with no time until you give it one. Four departure boards, every row led by a TIME cell. Refuses the category default: equal soft cards floating on gray with an indigo accent.

OWN-WORLD: Enamel navy header bands with white condensed caps; square quadrant plates with a big white numeral (1 red, 2 green, 3 blue, 4 slate); white boards on cool platform-white ground split by 1px rules, no card shadows; signal yellow reserved by law for committed time and the one primary action; red only for due/overdue. Archivo variable (condensed widths for bands and times, tabular figures everywhere). Near-square corners (2–4px). Dark: night-navy ground, boards one step up, same plates and yellow.

STORY: At a glance the user sees each board's load and which rows already have a slot (yellow plate) versus none (dashed --:--). They type into Inbox, drag rows between boards, tap the TIME cell to schedule, tick the square to finish.

FIRST VIEWPORT: 1440×900: full-width navy header band: wordmark, Matrix/Notes/Calendar/Dashboard tabs, search, yellow triage count, live HH:MM clock, account. Below, xl two-column: left 360px column holds Inbox board (capture row first) above Routines board; right 2×2 boards Do, Schedule / Delegate, Delete, each band = plate + name + hint + tabular count, rows = check · TIME · title/remarks · handle. Primary action (capture) sits at the top of the left column. No nested scroll areas; one page scroll.

FORM: The Departure Board, grounded list position 3 (dealt round 1, re-selected by the user from the shortlist as Impeccable's pick); seed key 2280db8d. Signature interaction: the TIME cell. Motion: a completed row departs once (strike, collapse, slide) — no scattered hover effects.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

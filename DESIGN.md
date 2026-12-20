---
name: Eisenhower Note
description: Decide what matters. Commit time to it.
colors:
  background: "oklch(0.966 0.006 255)"
  foreground: "oklch(0.22 0.035 262)"
  card: "oklch(1 0 0)"
  primary: "oklch(0.3 0.07 262)"
  primary-foreground: "oklch(0.985 0.004 255)"
  muted: "oklch(0.95 0.007 255)"
  muted-foreground: "oklch(0.47 0.03 262)"
  border: "oklch(0.895 0.01 255)"
  input: "oklch(0.85 0.014 255)"
  ring: "oklch(0.45 0.14 262)"
  destructive: "oklch(0.55 0.2 27)"
  band: "oklch(0.27 0.065 262)"
  band-foreground: "oklch(0.985 0.004 255)"
  band-muted: "oklch(0.8 0.03 262)"
  signal: "oklch(0.86 0.165 92)"
  signal-foreground: "oklch(0.2 0.03 262)"
  q1: "oklch(0.56 0.2 27)"
  q2: "oklch(0.52 0.13 152)"
  q3: "oklch(0.52 0.16 258)"
  q4: "oklch(0.54 0.025 262)"
  due-ink: "oklch(0.5 0.2 27)"
typography:
  page-title:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    letterSpacing: "0.01em"
  band-title:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    letterSpacing: "0.04em"
  band-count:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    fontFeature: '"tnum"'
  plate-numeral:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: '"tnum"'
  time:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: '"tnum"'
  tab:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    letterSpacing: "0.04em"
  column-head:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "10.5px"
    fontWeight: 600
    letterSpacing: "0.04em"
  body:
    fontFamily: "Archivo, Noto Sans Thai, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.375
  remark:
    fontFamily: "Archivo, Noto Sans Thai, sans-serif"
    fontSize: "12px"
    fontWeight: 400
  time-sm:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: "18px"
    fontFeature: '"tnum"'
  task-headline:
    fontFamily: "Archivo, Noto Sans Thai, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
  choice-name:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    letterSpacing: "0.04em"
  note-title:
    fontFamily: "Archivo, Noto Sans Thai, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.25
  note-body:
    fontFamily: "Archivo, Noto Sans Thai, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.625
  display-hero:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "0.005em"
  display-section:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.25
  display-close:
    fontFamily: "Archivo Narrow, Archivo, Noto Sans Thai, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.25
  lede:
    fontFamily: "Archivo, Noto Sans Thai, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.625
  note-sm:
    fontFamily: "Archivo, Noto Sans Thai, sans-serif"
    fontSize: "13px"
    fontWeight: 400
rounded:
  plate-sm: "2px"
  plate: "3px"
  board: "0.25rem"
spacing:
  gutter-sm: "12px"
  gutter: "16px"
  gutter-xl: "20px"
  row: "48px"
  band: "44px"
  header: "56px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.board}"
    height: "32px"
    padding: "0 10px"
  button-signal:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.signal-foreground}"
    rounded: "{rounded.board}"
    height: "44px"
  board-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-foreground}"
    typography: "{typography.band-title}"
    height: "{spacing.band}"
    padding: "0 12px"
  plate-q1:
    backgroundColor: "{colors.q1}"
    textColor: "{colors.card}"
    typography: "{typography.plate-numeral}"
    rounded: "{rounded.plate}"
    size: "28px"
  time-cell-committed:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.signal-foreground}"
    typography: "{typography.time}"
    rounded: "{rounded.plate}"
    width: "4.25rem"
    height: "36px"
  time-cell-empty:
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.plate}"
    width: "4.25rem"
    height: "36px"
  task-row:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    height: "{spacing.row}"
  quick-add:
    backgroundColor: "{colors.card}"
    typography: "{typography.body}"
    height: "{spacing.row}"
  day-board:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.board}"
  day-board-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-foreground}"
    height: "36px"
    padding: "0 10px"
  start-plate:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.signal-foreground}"
    typography: "{typography.time-sm}"
    rounded: "{rounded.plate-sm}"
    padding: "0 4px"
  now-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-foreground}"
    height: "{spacing.band}"
    padding: "8px 16px"
  now-line-plate:
    backgroundColor: "{colors.foreground}"
    textColor: "{colors.background}"
    typography: "{typography.time-sm}"
    rounded: "{rounded.plate-sm}"
    padding: "0 4px"
  timetable-block:
    textColor: "{colors.foreground}"
    rounded: "{rounded.plate}"
    padding: "4px 8px"
  month-chip:
    textColor: "{colors.foreground}"
    rounded: "{rounded.plate-sm}"
    height: "18px"
    padding: "0 4px"
  deadline-plate:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.plate}"
    padding: "4px 8px"
  deadline-plate-overdue:
    textColor: "{colors.due-ink}"
    rounded: "{rounded.plate}"
    padding: "4px 8px"
  rail-stop-overdue:
    backgroundColor: "{colors.q1}"
    textColor: "{colors.card}"
    rounded: "{rounded.plate}"
    size: "28px"
  rail-stop-today:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-foreground}"
    typography: "{typography.plate-numeral}"
    rounded: "{rounded.plate}"
    size: "28px"
  rail-stop-day:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    typography: "{typography.plate-numeral}"
    rounded: "{rounded.plate}"
    size: "28px"
  due-row:
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.plate}"
    height: "44px"
    padding: "8px"
  due-row-overdue:
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.plate}"
    height: "44px"
    padding: "8px"
  timebox-time-plate:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.signal-foreground}"
    rounded: "{rounded.plate}"
    width: "3.5rem"
    height: "36px"
  timebox-time-plate-past:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.plate}"
    width: "3.5rem"
    height: "36px"
  routines-strip:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    height: "32px"
    padding: "0 12px"
  choice-cell:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    typography: "{typography.choice-name}"
    height: "96px"
    padding: "12px"
  choice-plate:
    textColor: "{colors.card}"
    rounded: "{rounded.plate}"
    size: "32px"
  key-cap:
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.plate}"
    height: "24px"
    padding: "0 4px"
  task-on-board:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    typography: "{typography.task-headline}"
    rounded: "{rounded.board}"
    padding: "20px 16px"
  writing-board:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.board}"
    width: "56rem"
  writing-board-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-foreground}"
    typography: "{typography.band-title}"
    height: "48px"
    padding: "0 12px"
  note-switcher-row:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    height: "48px"
    padding: "8px 12px 8px 8px"
  note-switcher-row-current:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    typography: "{typography.body}"
    height: "48px"
    padding: "8px 12px 8px 8px"
  note-title-field:
    textColor: "{colors.foreground}"
    typography: "{typography.note-title}"
  note-body-field:
    textColor: "{colors.foreground}"
    typography: "{typography.note-body}"
    width: "72ch"
  button-demo:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.board}"
    height: "44px"
    padding: "0 20px"
  button-demo-inverse:
    backgroundColor: "{colors.band-foreground}"
    textColor: "{colors.band}"
    rounded: "{rounded.board}"
    height: "44px"
    padding: "0 20px"
  today-time-plate:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.signal-foreground}"
    rounded: "{rounded.plate}"
    width: "4.25rem"
    height: "36px"
  closing-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-foreground}"
    typography: "{typography.display-close}"
---

# Design System: Eisenhower Note

## Overview

**Creative North Star: "The Departure Board"**

A priority is a departure with no time until you give it one. The Matrix is four departure boards plus an Inbox and a Routines lane: each board is an enamel navy header band over white rows divided by hairline rules, and every row is led by a TIME cell. A row either shows a committed slot on a signal-yellow plate or an empty dashed `--:--`, so the page answers one question at a glance: which priorities already have a time.

The world is transit signage, not productivity software. Condensed caps on enamel bands, square numbered plates in four signal colors, tabular figures for every time and count, near-square corners, no floating cards. Density is high but calm: 48px rows, rules instead of padding-heavy containers, color spent only where it carries meaning. The rejected default is the category's: equal soft cards floating on gray with an indigo accent.

Dark mode is the same station at night: night-navy ground, boards one step lighter, the same plates and the same yellow.

**Key Characteristics:**

- Enamel navy header bands (app header and every board) with white condensed caps.
- Square quadrant plates: white numeral on red 1, green 2, blue 3, slate 4.
- White boards on cool platform-white ground, divided by 1px rules; no resting shadows.
- Signal yellow reserved by law for committed time.
- Archivo for task text, Archivo Narrow for the board's voice, tabular figures everywhere numbers appear.
- Near-square corners (2-4px).
- One page scroll; one authored motion (a completed row departs).

## Colors

A cool navy-and-white signage palette with one reserved yellow and four quadrant signals; everything else is tinted neutral at hue 255-262.

### Primary

- **Enamel Navy** (`band`): the header band behind the app bar, every board's title strip, and the phone bottom tab bar. The world's structural color.
- **Deep Navy Ink** (`primary`): the generic primary button fill and checked checkbox in light mode. In dark mode `primary` inverts to near-white with navy text, so generic primary actions never turn yellow.

### Secondary

- **Signal Yellow** (`signal`, text on it `signal-foreground`): the committed-time plate in a row's TIME cell, the header's Triage count button, and the schedule picker's Save. On the Calendar the same meaning carries to every active block's start-time plate (day boards, timetable blocks, the NOW band's Next / On now departure); settled (done or archived) blocks drop to a muted plate. On the homepage the sample Today board's time plates are committed-time plates too. Nothing else: text selection uses the focus blue (`ring`, 28% mix), not yellow.

### Tertiary (quadrant signals)

- **Do Red** (`q1`): the Q1 plate and drop outline; also due-today/overdue remarks, the Q1 overload notice, and on the Dashboard the Deadline Rail's overdue segment, overdue stop, and OVERDUE stop label. It also supplies the overdue wash (q1 at 10% with a q1/40 border).
- **Due Ink** (`due-ink`; dark mode `oklch(0.76 0.14 27)`): red text that sits on the q1 wash: overdue deadline plates and month deadline chips on the Calendar, and the "Due MMM d · Nd late" remark on the Dashboard's overdue rows. It is Do Red darkened (lighter in dark mode) so the text holds AA on the tint, where q1 itself does not.
- **Schedule Green** (`q2`): the Q2 plate, drop outline, calendar tint.
- **Delegate Blue** (`q3`): the Q3 plate, drop outline, calendar tint.
- **Delete Slate** (`q4`): the Q4 plate, drop outline, calendar tint. Delete work only: routines are never painted slate.

Each quadrant also derives a **Tint** for calendar blocks: the quadrant mixed at 12% into Board White (`color-mix(in oklab, var(--qN) 12%, var(--card))`) with a 45% quadrant border. The mix is opaque so hour rules never show through, and text on it stays Navy Ink.

On the Triage choice board each quadrant cell takes a lighter **Wash** on hover: the quadrant at 10% into Board White (`color-mix(in oklab, var(--qN) 10%, var(--card))`), fill only, no border, the name and hint staying ink and muted ink.

### Neutral

- **Platform White** (`background`): page ground, a cool off-white under the boards.
- **Board White** (`card`): board and row surface.
- **Navy Ink** (`foreground`): text; also the base for the drag-lift shadow tint, the Calendar's NOW line and its time plate, and the selected day board's outline. At 30% it marks routine and inbox minutes in a day board's hours bar.
- **Band Muted** (`band-muted`): inactive tabs, hints, and search text on the band; on the Notes band, the switcher's chevron and "N notes" count, the Saved / Saving… state, and the resting delete icon.
- **Rule Gray** (`border`): the 1px seams between rows and around boards.
- **Field Stroke** (`input`): dashed empty TIME cell border, scrollbar thumb.
- **Muted Ink** (`muted-foreground`): remarks, column heads, Delete titles, empty-board notes.
- **Focus Blue** (`ring`): focus rings on light surfaces; on Notes, also the text caret in both fields and the seam under the title while either field has focus.
- **Error Red** (`destructive`): form and load errors, and the confirm button of an irreversible delete (task, note, recurring series). Nothing else.

### Named Rules

**The Signal-Yellow Law.** Yellow appears only on committed-time plates (a TIME cell that has a slot), the Triage count button, and the schedule picker's Save. Never on tabs, the clock, focus rings, or generic primary buttons. On the Calendar, an active block's start-time plate is a committed-time plate. If yellow shows up anywhere else, something is lying about committed time.

**The Red Means Due Rule.** Red is reserved for due today/overdue remarks and for Q1 as its quadrant signal (plate, drop outline, overload notice). It is never decoration or a generic alert color.

**The Due Ink Rule.** Red text on a q1 wash is always Due Ink, never q1. q1 stays for fills, rails, borders, and red text on plain board or band surfaces.

**The Never Color Alone Rule.** Color is never the only quadrant signal: a plate always carries its numeral and sits beside the quadrant name.

**The Ink Now Rule.** NOW is ink: a 2px Navy Ink rule with an ink time plate on the timetable, plain band-white figures on the NOW band. NOW is never yellow (yellow is committed time) and never red (red is due).

**The Opaque Fill Rule.** Any quadrant fill on a cell inside a seamed board (a `gap-px` grid over Rule Gray, or a column crossed by hour rules) is an opaque `color-mix` into Board White, never a translucent quadrant alpha: the seams behind would show through and read as a grid inside the cell.

**The Neutral Routine Rule.** Routines carry no quadrant color. They render neutral with a Repeat line icon (month chips) or a neutral fill (timetable), and count as foreground/30 in hours bars; they are never painted Q4 slate.

## Typography

**Display Font:** Archivo Narrow (with Archivo, Noto Sans Thai, sans-serif)
**Body Font:** Archivo (with Noto Sans Thai, sans-serif)
**Thai:** Noto Sans Thai, second in every stack, so Latin stays in Archivo and only Thai characters switch. It is loopless, like signage, and variable in weight and width: in the condensed voice (`caps`) it narrows to 87.5% to sit beside Archivo Narrow. It is not preloaded; it downloads on the first page that shows Thai.
**Label/Mono Font:** Geist Mono is loaded as `font-mono` but carries no role on the Matrix.

**Character:** Archivo Narrow is the board's voice: condensed caps that read like station signage and keep times and counts tight. Archivo carries the human text of each task at a comfortable reading weight.

### Hierarchy

- **Page title** (700, 1.5rem, 0.01em, Narrow): the Dashboard's "Dashboard" heading, followed on the baseline by the date in 600 14px 0.04em uppercase Narrow, muted.
- **Band title** (700, 15px, 0.04em, uppercase, Narrow): board names and the wordmark (0.03em).
- **Band count / clock** (600, 1.125rem, tabular, Narrow): the per-board task count and the live HH:MM clock.
- **Plate numeral** (700, 17px, line-height 1, tabular, Narrow): the quadrant number on its plate.
- **Time** (700, 16px, tabular, Narrow): the zero-padded 24h time on a committed plate, over a 10px 700 uppercase day label; the empty `--:--` is 15px 600.
- **Tab** (600, 13px, 0.04em, uppercase, Narrow): header page tabs; 11px/0.03em on the phone tab bar.
- **Column head** (600, 10.5px, 0.04em, uppercase, Narrow): the TIME / TASK strip under a band.
- **Body** (15px, line-height 1.375, Archivo): task titles and the capture field; weight varies by quadrant (see below).
- **Remark** (400, 12px, Archivo): status, due, estimate, cadence under a title; estimates tabular.
- **Small time** (700, 12px, line-height 18px, tabular, Narrow): calendar start-time plates and the NOW line's plate; 11px/16px on day boards, 15px on the NOW band's departure plate. Hour labels on the timetable axis are 12px 600 tabular.
- **Calendar title** (700, 18px, 0.02em, Narrow): the toolbar's period title (`Week 39 · Sep 21–Sep 27, 2026`).
- **Rail stop label** (700, 15px, 0.04em, uppercase, Narrow; the band-title style on a white board): Deadline Rail stop headings (OVERDUE, TODAY, TOMORROW, weekday), followed by a 600 14px tabular muted count. Sub-strip headings (Routines, Export & backup) use the same voice at 13px.
- **Late remark** (600, 13px, tabular, Narrow, Due Ink): "Due Sep 22 · 4d late" under an overdue title.
- **Task headline** (600, 1.5rem, 1.75rem from `sm`, line-height 1.25, Archivo, `text-wrap: pretty`): the single task under decision on the Triage board, over a 14px muted remarks line (due in q1 600 when due today or overdue, tabular estimate).
- **Choice name** (700, 1.125rem, 0.04em, uppercase, Narrow): DO / SCHEDULE / DELEGATE / DELETE on the Triage choice cells, beside a 32px plate with a 19px numeral and over a 13px muted hint. The Inbox Zero headline is the same voice at 1.875rem.
- **Note title** (600, 1.75rem, line-height 1.25, Archivo): the open note's title field on the Writing Board; placeholder "Untitled note" in muted ink at 70%.
- **Note body** (400, 16px, line-height 1.625, Archivo): the note's markdown body, set as plain text in a measure capped at 72ch. The one place inside the app where body text runs above 15px: it is for reading and writing paragraphs, not scanning rows.

### Homepage display ramp

The public homepage (`/`, the same page signed in or out) speaks louder than the app, in the same condensed voice. These steps live on the homepage only; app screens never use them.

- **Hero** (700, 2.75rem, 3.75rem from `sm`, 4.25rem from `lg`; line-height 1.02, 0.005em, Narrow, balanced): the one h1, "Decide what matters. Commit time to it."
- **Section head** (700, 2rem, 2.5rem from `sm`, line-height 1.25, Narrow, balanced): each section's h2.
- **Closing head** (700, 2.25rem, 3rem from `sm`, line-height 1.25, Narrow, balanced): the h2 on the closing navy band, over a 15px band-muted line.
- **Lede** (400, 17px, line-height 1.625, Archivo, muted ink, `text-wrap: pretty`): the paragraph under the hero and each section head, capped at 34rem (hero) or 40rem.
- **Small note** (400, 13px, Archivo, muted ink): the demo note under the hero buttons, the Today board's live line, and the footer credit.
- Section body copy (quadrant descriptions, timetable entries) stays at 15px relaxed; quadrant names use the Choice name voice (700, 1.125rem caps) with a 13px 600 muted hint on the same line; timetable terms are 700 13px caps.

### Named Rules

**The Condensed Voice Rule.** Bands, tabs, column heads, plates, and times speak in Archivo Narrow with tracking no wider than 0.04em; task text speaks in Archivo. Every time and count uses tabular figures. In code the caps voice is the `caps` utility (Archivo Narrow, 0.04em, uppercase), paired with a size and weight.

**The Thai Room Rule.** Thai stacks vowels and tone marks above and below the letters, so user text never sits on a line height under 1.375 (`leading-snug`), above all in inputs and truncated rows, which clip. Uppercase does nothing to Thai; `caps` only narrows it.

**The Ink Weight Rule.** Title weight encodes importance: Do titles 600, Schedule/Delegate/Inbox/Routines 500, Delete 400 in muted ink.

**The Geometric Precision Rule.** The root sets `text-rendering: geometricPrecision` and buttons, inputs, selects, and textareas inherit it; without this, Archivo mis-spaces bold glyphs in form controls.

## Layout

One page scroll: the Matrix pane is the only scroll container; boards never scroll internally and never clip rows. Content sits in a centered column up to 92rem with 12px padding and gaps on phones, 16px from `sm`, 20px padding at `xl`.

At `xl` (1280px) the page is two columns: a left column up to 23rem holding the Inbox board (capture row first) above the Routines board, and a right 2x2 grid of Do, Schedule / Delegate, Delete. From `lg` (1024px) the quadrants form the 2x2; below `lg` all boards stack (Inbox, quadrants, Routines last), a sticky board index with mini plates and counts sits under the header, and the header tabs move to a fixed bottom tab bar.

The Calendar's Week view stacks a toolbar, the week strip, the NOW band, an optional Due row, and one day's timetable. From `lg` the strip is seven equal columns (8px gaps); below `lg` it is a horizontally snap-scrolling row of 9rem boards. The timetable is a single-day, 24-hour axis at 56px per hour with a 3.5rem hour gutter, auto-scrolled to the current hour (or 07:00 on other days); overlapping blocks split into side-by-side lanes. Day view is the NOW band and timetable alone. Month is a seven-column grid under an Enamel Navy weekday band, days outside the month on a muted fill. Phone toolbar controls grow to 44px.

Notes is one Writing Board: a centered board up to 56rem (12px page padding on phones, 20px from `sm`) that fills at least the viewport height and grows with its note (`flex: 1 0 auto`), so a long note scrolls the page, never the board. Inside, the fields sit in a centered column capped at 72ch with 16px side padding (40px from `sm`), 20px top (32px from `sm`), 32px bottom. The open note is owned by the URL (`/notes/<id>`, also the palette's deep link) and falls back to the most recently edited note; switching replaces the URL without scrolling.

The Dashboard is a centered column up to 80rem (12px padding and gaps on phones, 20px padding and 16px gaps from `sm`): the page title row, then from `lg` two columns at 2fr / 1fr, the Due & overdue board left and Today at a glance right (top-aligned), then a full-width Export & backup row. Below `lg` the three stack in that order.

Triage is full-screen, outside the app shell: a full-width 56px Enamel Navy band (content capped at 64rem, 12px padding, 20px from `sm`), then one centered column up to 42rem: the task board, 16px gap, the choice board. On phones the column starts 12px under the band; from `sm` it centers vertically. The choice board is a 2x2 in matrix order at every width (1 Do / 2 Schedule; 3 Delegate / 4 Delete), cells at least 96px tall with 12px padding (112px and 16px from `sm`). The Inbox Zero board narrows to 28rem.

The signed-out screens (sign in / sign up, forgot password, choose a new password) are one Entrance Board on Platform White, outside the app shell: 24rem wide, centered from `sm` (20px padding), and on phones pinned 40px from the top with 12px side padding so the keyboard never covers the form.

The public homepage is one page scroll in a centered column up to 80rem (12px side padding, 20px from `sm`), sections alternating Platform White and full-bleed Board White bands closed by 1px rules above and below (`border-y`), each 56px tall in vertical padding (80px from `lg`). The first viewport is a 12-column split from `lg`: copy on 5 columns, the sample Today board on 7, 48px apart, vertically centered; below `lg` the board stacks under the copy. The "Everything" section splits 4 / 8 from `lg`, heading beside the list. The closing band is full-bleed Enamel Navy, heading and buttons side by side from `lg`, stacked below.

Row anatomy is fixed-width cells: 44px check cell, 4.25rem TIME cell, flexible title/remarks cell (min height 48px, 12px horizontal padding), 40px drag handle. Board bands are at least 44px tall; the app header is 56px. Touch targets are 44px minimum: controls that are compact on desktop grow on phones with `max-sm:min-h-11`, and a 36px band control keeps its size and gets a 4px invisible `::after` pad instead.

## Elevation & Depth

Flat by construction. Boards and rows separate on 1px seams and tonal steps (platform-white ground, white boards; in dark, night-navy ground and boards one step lighter). The only shadow in the system belongs to the lifted row while it is dragged.

### Shadow Vocabulary

- **Drag lift** (`box-shadow: 0 14px 32px -10px oklch(0.2 0.04 262 / 0.45), 0 2px 6px oklch(0.2 0.04 262 / 0.12)` plus a 1px `foreground/15` ring): the row in the drag overlay. A 35%-opacity placeholder marks where the row will land: in its own board, or in the board it's dragged into, whose rows slide apart to make room.

### Named Rules

**The Seams Not Shadows Rule.** Boards and rows divide on 1px rules. Only the lifted drag row gets elevation.

**The Flat Popover Rule.** A popover in this world is a small board, not a floating card: 4px corners, a 1px Rule Gray frame, no shadow and no ring, rows divided by 1px seams (the Note Switcher is the reference).

## Shapes

Near-square everything. Plates and TIME cells are 3px; the sticky index's mini plates 2px; boards, generic buttons, and inline alerts 4px (`--radius`, 0.25rem); header controls about 2.4px. Plates are true squares (28px on bands, 20px in the index). The empty TIME cell is a dashed 1px outline of the same footprint as the filled plate, so scheduling fills a slot rather than changing a shape. The brand mark is the matrix itself: four 1px-radius squares in the four quadrant colors. The app icons (tab, favicon, home screen, installed app) are the same mark on Enamel Navy, and the link-preview image sets it beside the condensed wordmark, the tagline and the four numbered quadrant plates; all are drawn by `scripts/generate-icons.mjs`; the installed app's title bar is Enamel Navy too. Calendar plates keep the same geometry at smaller sizes: 24px date plates (3px), 18px block numeral plates and 14px month numeral plates (2px), and 2px start-time and NOW plates. Triage choice plates grow to 32px (3px corners); key caps are 24px outlined squares with 3px corners.

## Components

### Buttons

Plain and flat; color carries meaning, not the button.

- **Shape:** 4px corners.
- **Primary:** Deep Navy Ink fill with near-white text, 32px tall, 10px horizontal padding, 14px 500. In dark mode, near-white fill with navy text.
- **Signal** (`variant="signal"`): Signal Yellow fill with navy text, 44px tall, for the schedule picker's Save only; the header's Triage count uses the same fill at 36px, 700, with a tabular count.
- **Band outline** (`variant="band-outline" size="band"`): on a navy band, "New task" and "New note" are a 36px, 1px white/25 outline with 600 white text that strengthens to white/50 with a white/8 fill on hover.
- **Band ghost** (`variant="band-ghost" size="band-icon"`): a bare 44px band-muted icon button that turns band-white with a white/8 fill on hover (the note's delete).
- **Hover / Focus:** hover darkens to 90%; focus shows a ring (band-white on a band), with a 1px press nudge on active.
- **Try the demo** (`DemoButton`, shared by the sign-in page and the homepage): 44px minimum, 600, with a trailing arrow line icon ("Opening the demo…" while it works), errors below it in Error Red. On sign in it is the outline button; on the homepage it is the primary (Deep Navy Ink, 20px padding, 15px), and on the closing navy band it inverts to a Band White fill with Enamel Navy text and a band-white focus ring offset on the band. Never yellow: the demo commits no time.
- **Outline / Ghost:** bordered or bare with a muted fill on hover, for Cancel and secondary actions. "Mark done" and "Done today" are outline buttons in ink with a check icon: green is Q2, never "success".

### Cards / Containers (Boards)

- **Corner Style:** 4px.
- **Background:** Board White, with an Enamel Navy band on top: plate, name, hint (band-muted, hidden on phones), and a right-aligned tabular count.
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1px Rule Gray; rows divided by 1px rules. While a row is dragged over it, the target board gets a 2px outline in its quadrant color (offset 2px; Inbox uses foreground/60).
- **Band end slot:** an optional item placed at the band's right end, before the count (the homepage Today board's clock); when present it takes the right alignment and the count follows it.
- **Column heads:** a 28px muted strip reading TIME / TASK, shown when the board has rows.
- **Empty state:** one row-height muted sentence, no illustration. Shown only once the data has loaded.
- **Loading state:** the board keeps its band (plate, name, hint) and shows placeholder rows in the real row anatomy instead of its empty sentence: an 18px check square, a TIME-cell slab, a title bar, all flat foreground/9% bars with 2px corners (3px for the check and TIME). The band's count is a short band-white/20 bar. Calendar day boards, the NOW band, the Dashboard boards, the Notes writing board and the Triage desk follow the same rule: same frame, bars where data goes. Bars are hidden from screen readers; each page announces "Loading…" once through a status region and marks the board `aria-busy`.

### Inputs / Fields

- **Capture row (Quick add):** a borderless 48px field at the top of the Inbox with a leading plus icon and "Add a task… (Enter)"; an Enter hint appears once text is typed. Focus shows an inset 2px ring.
- **Checkbox:** 18px square with 3px corners and a foreground/40 stroke, centered in a 44px hit cell; checked fills with primary.

- **Note fields (Writing Board):** borderless, transparent title and body fields with a Focus Blue caret. The only visible focus is the 1px seam between them, which turns from Rule Gray to Focus Blue while either field has focus. The body grows with its content (`field-sizing: content`, with a scroll-height fallback), a minimum of 50vh, never scrolling internally or resizing by hand.

### Navigation

- **Header band:** 56px Enamel Navy: brand mark and condensed wordmark, uppercase condensed tabs (band-muted, white when hovered or active; the active tab carries a 3px white underline), search field (white/8 fill), New task, Triage count, live clock, account initial ("G" for a guest, whose menu reads "Guest demo" and offers Create an account and Leave demo in place of Sign out) Below 360px wide, New task shows its plus icon only (same accessible name) so the row fits a 320px phone.
- **Phone:** a fixed four-tab bottom bar on the band color with icon over 11px caps; the active tab gets a 3px white top bar. A sticky, horizontally scrolling board index sits under the header below `lg`.

### TIME Cell (signature)

The one control every row leads with. Without a slot: a 4.25rem by 36px dashed Field Stroke outline reading `--:--` in muted condensed figures; on hover, the stroke and text darken to foreground. With a slot: a Signal Yellow plate with the day in 10px caps over the zero-padded 24h time (`SUN / 09:00`). Missed (a one-off slot from this week that ended with the task still open): the same footprint in Muted Surface with a solid foreground/20 stroke and muted text, `MISSED` in 10px caps over the time struck through; hover darkens it like the empty cell. Never yellow (the time is no longer to come) and never red (red is for deadlines). Every state opens the schedule picker.

### Quadrant Plate

28px square, 3px corners, quadrant color fill, white numeral in condensed bold. Inbox and Routines get an outlined plate (inset white/40 ring) holding a line icon instead of a numeral.

### Day Board (Week Strip)

A small departure board per weekday; choosing one opens that day as the timetable below.

- **Band:** 36px Enamel Navy with a 24px date plate (outlined with an inset white/40 ring; today inverts to a band-white plate with navy figure), the weekday in 13px condensed caps, a band-muted TODAY label on today, and a right-aligned tabular block count.
- **Body:** up to three entries, each a yellow start-time plate plus the title in 12px; settled blocks show a muted plate and struck-through muted title. "+N more" in muted 11px; an empty day reads "No timeboxes".
- **Footer:** a 6px hours-committed bar (full = 8 hours) split by quadrant in order Q1–Q4, then routines/inbox at foreground/30; the tabular total; and "N due", in Do Red with a triangle icon when any is overdue.
- **States:** 4px corners, 1px Rule Gray; hover strengthens the border to foreground/30; selected carries a 2px Navy Ink outline offset 2px (no shadow). It is a pressed-state button.

### NOW Band

The departure line for the focused day: an Enamel Navy strip (min 44px) directly above the timetable. Today it reads NOW with the live HH:MM, an "On now" departure while a block runs, and NEXT with a yellow start plate, the title in 600, and a band-muted countdown ("in 30m"). Labels are 11px condensed caps in band-muted. On other days it summarises the day ("3 timeboxes · 2h 45m committed"). Right-aligned: "N due today" in condensed caps and, when any exist, an "N overdue" plate in Do Red with band-white text. It re-renders every 15 seconds; nothing animates.

### NOW Line

On today's timetable, a 2px Navy Ink rule across the column at the current minute, led by an ink time plate (Navy Ink fill, ground-colored figures, 2px corners). See The Ink Now Rule.

### Timetable Block

- **Active:** the quadrant Tint with ink text (13px 600), 3px corners, 4px/8px padding. It leads with an 18px numeral plate, then a yellow start-time plate, then the title (two lines when the block is at least 56px tall); a condensed tabular range (`8:00–10:00`) follows when there is room. In shared lanes on phones the start plate drops out and the range line carries the time.
- **No quadrant (routines, inbox):** a neutral secondary fill with a foreground/25 border; recurring blocks prefix a Repeat line icon.
- **Done:** muted fill and muted text with a check icon, no numeral or start plate (a done task's slots, an ended routine's past slots, or a routine occurrence ticked off that day).
- **Unlink:** a 24px card plate with an X line icon in a 44px corner hit area, revealed on hover or focus and always shown on touch.

### Month Chip

A 18px line per block in the month cell: 2px corners, 11px 500 text. Quadrant blocks take the Tint and lead with a 14px numeral plate; routines stay card-neutral with a Repeat line icon; done blocks are muted with a check icon. The day number is a 24px condensed plate, filled Enamel Navy for today.

### Deadline Plate

Deadlines sit in a Due row above the timetable (labelled DUE in the hour gutter) as plates: 3px corners, 1px border, a condensed 11px "deadline:" label at 75% opacity, then the title in 500. Overdue plates take a q1 10% wash, a q1/40 border, Due Ink text, and a leading triangle icon. Month cells carry deadlines as dashed 18px chips (foreground/25 border); overdue ones take the same wash, border, and Due Ink text.

### Deadline Rail (Dashboard)

The Due & overdue board's body: a vertical line that runs from what slipped to the week ahead.

- **Rail:** a 2px line centered in a 3.5rem gutter, foreground/50; the overdue stop's segment is solid Do Red. The line starts at the first stop's center and ends at the last stop's center.
- **Stops:** 28px square plates, 3px corners, sitting on the rail. Overdue is a Do Red plate with a white triangle line icon; Today is an Enamel Navy date plate with the band-white day number; later days are Board White plates with a 1px foreground/50 ring and ink numeral. Only days with something due get a stop (Today, Tomorrow, then weekday names, seven days out).
- **Stop heading:** an h3 in condensed caps beside the stop (OVERDUE in Do Red, others ink) with a muted tabular count; its rows follow, divided by 1px rules.
- **Band:** Enamel Navy with an outlined plate holding a calendar-clock line icon, the hint "what slipped, what's coming", and the total due count. Empty: "Nothing due this week."

### Due Row

A 44px minimum button row that opens the task: a 20px quadrant numeral plate (or an outlined Inbox plate: foreground/30 inset ring with an inbox line icon), the title at 15px with its quadrant's ink weight, and a fixed 3.5rem (4rem from `sm`) muted condensed name cell (Do, Schedule, Inbox). Hover takes a muted/70 fill. Overdue rows become their own 3px-cornered plate: the q1 10% wash, a 1px q1/40 border, 4px vertical margin, hover deepening to q1 15%, and a Due Ink late remark under the title.

### Today at a Glance (Dashboard)

- **Timebox row:** a 48px minimum button: a 3.5rem by 36px time plate (15px 700 tabular Narrow, `HH:mm`) that is Signal Yellow while the block is running or ahead and muted once it is past or done; then an 18px numeral plate (or a muted Repeat line icon for routines) and the 15px title in its ink weight (settled titles muted); a condensed tabular range line (`9:00–10:30`) below, with an ink "On now" tag in caps while the block runs.
- **NOW divider:** a row with the ink time plate (the NOW Line's plate) and a 2px Navy Ink rule, placed before the first timebox that has not started, or trailing after the last one once the whole day is behind. It updates each minute.
- **Routines strip:** a 32px muted/70 sub-band with 1px rules above and below: ROUTINES in 13px condensed caps, "N of M done" right-aligned in muted tabular figures. Routine rows are a 44px check cell (18px checkbox) plus a Repeat line icon and title; ticked rows strike through in muted ink.

### Export Row (Dashboard)

A quiet footer, not a board: a 1px top rule, a muted 13px condensed caps heading, outline buttons (JSON, Markdown, Calendar (.ics)) and a ghost Import JSON, 36px tall (44px on phones), each with a leading line icon, and a muted 12px note.

### Triage Sorting Desk

One task on the board, four platforms laid out as the matrix. Full-screen, outside the app shell.

- **Band:** 56px Enamel Navy across the full width: the brand mark (the four-plate matrix), TRIAGE in band-title caps, "N remaining" in 15px 600 tabular band-muted, and a right-aligned 44px exit (X line icon, band-muted, band-white on hover).
- **Task board:** a board with a 44px Enamel Navy band (outlined Inbox plate with an inbox line icon, INBOX caps, "oldest first" hint in band-muted hidden on phones, right-aligned tabular count), then the title as the Task headline with its remarks line, 20px/16px padding (28px/24px from `sm`). The board sits inside a persistent `aria-live="polite"` region so each incoming task, and Inbox Zero, is announced. Each new task takes the fresh-row fade (200ms, opacity only); no other motion.
- **Choice board:** one board, not four cards: a 4px-cornered 1px Rule Gray frame whose cells sit on a `gap-px` grid over Rule Gray, so the seams are the board's own rules. Each cell is a Board White button: 32px numeral plate, Choice name, and from `sm` a right-aligned key cap (24px, 1px border, 3px corners, 13px 600 tabular muted Narrow) holding the single digit; the hint below. Hover takes the quadrant Wash (see Colors); focus is an inset 2px ring. A 13px muted condensed caps line below the board reads "Press 1–4 to sort · Esc to exit" (from `sm` only).
- **Inbox Zero board:** a 28rem board, centered text: 44px band with an outlined plate reading 0 and INBOX, then "Inbox zero" in condensed bold, "Every task has a quadrant." in muted 14px, and a primary "Back to workspace" button at 44px.
- **Keyboard:** bare keys only. 1–4 assign Q1–Q4 and Esc exits to the workspace; auto-repeat, any Cmd/Ctrl/Alt combination, and keystrokes in inputs, textareas, selects, or contenteditable targets are ignored, so holding a key never empties the inbox and browser shortcuts stay intact.

### Writing Board (Notes)

One wide board for the open note; its band is the only chrome.

- **Band:** a 48px minimum Enamel Navy strip: an outlined plate (inset white/40 ring) with a sticky-note line icon, the Note Switcher trigger, then right-aligned the save state ("Saved" / "Saving…" in 13px 600 0.04em condensed caps, band-muted, in a polite live region), New note (a 36px band-outline button: 1px white/25 border to white/50 with a white/8 fill on hover, plus icon and 14px 600 label; icon-only on phones in a 44px hit area, name kept for assistive tech), and a 44px delete icon button (band-muted, band-white with a white/8 fill on hover). Delete asks first ("Delete this note?", a destructive Delete confirm).
- **Band (cont.):** before New note, a 44px band-ghost toggle: an eye icon named "Preview" while writing, a pencil named "Edit" while previewing.
- **Body:** the note fields (see Inputs), title over seam over body. In Preview the body field gives way to the rendered note at reading size (16px, relaxed leading), with no frame.
- **Rendered markdown (Preview here and in the task editor):** headings in 600 weight; lists, with checklist items losing their bullet (the checkbox is the marker); links in primary ink, underlined, opening in a new tab; code on the muted fill with 3px corners (blocks 4px, scrolling sideways); quotes behind a 1px rule; tables ruled with 1px seams and a muted header row, no stripes; math set by KaTeX in its own Latin Modern faces, display formulas centred and scrolling sideways when wide. KaTeX and its fonts load only for a note that contains math.
- **Empty state:** a band with the outlined plate, NOTES in band-title caps and a tabular 0, then centered on the board: "No notes yet — capture a thought." in 15px muted ink over a 44px primary New note button with a plus icon. No illustration.

### Panel (task editor, schedule picker)

The two overlays that hold a task: one shape, one edge per device.

- **Placement:** from `sm` up, a right-hand panel 28rem wide at full height with a 1px seam on its open edge. On phones, a bottom sheet across the full width with 4px top corners: the task editor stands 2.5rem short of the top (a long form that brings up the keyboard), the schedule picker is only as tall as its fields.
- **Header:** a 48px Enamel Navy band, the title in band-title caps (`EDIT TASK` with its status in a band-muted outlined chip; `SCHEDULE`), and a band-ink ✕ (44px on phones) at the right. The picker names its task on a muted lede strip under the band, up to two lines.
- **Body and footer:** the body scrolls on its own (scroll contained); the actions stay pinned at the foot, clear of the home indicator.
- **Scrim:** flat navy ink at 32%, no blur.
- **Motion:** the panel slides the full distance from its edge and does not fade: 300ms decelerating in (`cubic-bezier(0.05, 0.7, 0.1, 1)`), 200ms accelerating out (`cubic-bezier(0.3, 0, 0.8, 0.15)`); the scrim fades in step. It keeps its content until it is gone. Reduced motion: no slide, a 150ms fade.
- **Focus:** moves into the panel on open and returns to whatever opened it on close.

### Note Switcher

The band's signature: every note, one click away.

- **Trigger:** the current title in band-title caps (truncating), a band-muted chevron, and from `sm` a 13px 600 tabular band-muted "N notes" count; 44px tall, white/8 fill on hover, band-white focus ring.
- **Popover:** up to 24rem wide (viewport minus 1.5rem on phones), aligned to the trigger's start, flat per the Flat Popover Rule; the list caps at 60vh. Notes are ordered by last edit.
- **Rows:** 48px minimum buttons: a 16px leading check slot (a check icon on the current row only), the title at 15px (600 current, 500 others), a right-aligned edited-at stamp in 13px 600 tabular muted Narrow (`HH:mm` for today, `MMM d` otherwise), and below it a 13px muted one-line preview: the body's first non-empty line with markdown markers stripped ("No additional text" when empty). The current row sits on the muted fill and carries `aria-current`; others take muted/60 on hover; focus is an inset 2px ring.

### Entrance Board (sign in, password reset)

The station entrance: the same board, with the brand where a plate would be.

- **Band:** a 48px minimum Enamel Navy strip: the brand mark as a link to the homepage (a 44px target, "Eisenhower Note homepage", band-white focus ring), then the screen's title as its page heading in band-title caps ("Eisenhower Note" on sign in, "Reset your password", "Choose a new password").
- **Lede strip:** 13px muted ink on muted/70, one line under the band ("Sign in to your workspace" / "Create your account"), divided by a seam.
- **Setup notice** (Supabase not configured): a 12px strip on the muted fill under the lede, the same neutral notice as the app shell's. Never yellow.
- **Form:** 16px padding (20px from `sm`): 14px 600 labels over 44px fields, an optional right-aligned 12px text link beside the label ("Forgot password?"), then a full-width 44px primary button. Errors are 14px 500 Error Red text announced as alerts; a confirmation ("check your email", "password updated") is a neutral muted box with a check icon, never green: green is Q2.
- **Demo section** (sign in only): under a seam after the form, at the form's padding: "Just looking? Open a sample workspace. No account needed." in 14px muted ink over a full-width 44px outline button in ink, 600, "Try the demo" with a trailing arrow line icon ("Opening the demo…" while it works). Outline, never primary or yellow: signing in stays the board's main action, and the demo commits no time. Its error uses the form's Error Red line.
- **Demo launch** (`/demo`): the same board titled "Guest demo", lede on the 7-day deletion, a 44px status row "Opening the demo…" with a 16px spinning loader line icon (held still under reduced motion), and a footer strip "Home · Sign in". On failure the status row gives way to the Error Red line over a full-width 44px primary "Try again".
- **Footer strip:** a 48px row under a seam with the way across or back in 14px muted ink and a 600 primary text link ("Don’t have an account? Sign up" on /login, "Already have an account? Sign in" on /signup, "Remembered it? Back to sign in"; each goes to the other page), the link padded to a 44px hit area.

### Demo Strip (guests only)

A notice, not a board: the same neutral muted strip as the setup notice, shown under the header band while a guest explores the demo (a labelled `section`, "Guest demo"). At least 36px tall with the header's side padding: GUEST DEMO in 12px 700 caps ink, then 13px muted ink "Sample data, private to you. It’s deleted 7 days after you started." (hidden on phones so the strip stays one line: label and buttons only), then, right-aligned, two 600 primary text buttons separated by a muted middle dot: "Create an account" (ends the guest session, opens sign-up; "Opening…" while it works) and "Leave demo" (ends it, opens the homepage; "Leaving…"), each 44px tall on phones. Never yellow or red: it carries no committed time and nothing is due.

### Homepage (signed-out `/`)

A product page built from the app's own boards: no illustrations, no floating screenshots, no invented testimonials.

- **Header band:** 56px Enamel Navy, content capped at 80rem: the brand mark and condensed wordmark as a home link (44px tall), right-aligned Sign in as a band-outline button (44px on phones); when the browser holds a session it reads "Open workspace" and leads to the Matrix, same button.
- **Hero:** the Hero head, the Lede, then Try the demo (primary) beside Create an account (outline, 44px, 600 15px, 20px padding), 12px apart, and a Small note under them.
- **Quadrant list:** one seamed board, not four cards: a 4px-cornered 1px Rule Gray frame over a `gap-px` grid (two columns from `sm`), each cell Board White with 20px padding (24px from `sm`): a 32px quadrant plate, then the name and hint, then the body line.
- **Screen frames:** each real-app capture is a figure framed as a board: a 4px-cornered Rule Gray frame, a Board Band (outlined plate with a line icon, the page name as an h3 in band-title caps, a hint), then the capture edge to edge. The captures are made by `npm run screenshots`, cropped below the app's own header so the frame's band is the only band, and cut on a row seam. Four versions per page, desktop and phone in light and dark; only the one matching the breakpoint (`sm`) and theme shows.
- **Timetable list:** a definition list with a 1px rule above, below and between entries, 14px vertical padding: the term in 13px caps on a 9rem column from `sm`, the description beside it.
- **Closing band:** full-bleed Enamel Navy: the Closing head, a band-muted 15px line, Try the demo inverted, and Create an account as a band-outline button at 44px, 20px padding.
- **Footer:** one 13px muted line, 24px vertical padding: the credit and source links in 600 ink (underlined on hover, 44px tall on phones) separated by middots.

### Today Board (homepage signature)

A sample board for one day, in the Departure Board's own anatomy, where the visitor makes the app's one core move. Sample data only; nothing is saved.

- **Band:** outlined plate with a calendar-clock line icon, TODAY as the board's h2, the date as the hint ("Thu 17 Dec", hidden on phones), then in the band's end slot the live HH:MM clock (600 1.125rem tabular Narrow, the Band count voice) closed by a 1px white/25 seam and 12px padding before the tabular count.
- **Rows:** 48px minimum, 1px seams. The quadrant plate leads (20px, in the 44px check column), then the TIME cell, then the title in its ink weight over a 12px remark. Because the board is a single day the plates carry time only: 4.25rem by 36px Signal Yellow, 17px 700 tabular figures, no day label. "Due today" is 600 Do Red text on the plain board.
- **The wish row:** one row has no time: the dashed `--:--` TIME cell, as a button, over the remark "No time yet, so it's still a wish". Pressing it commits 17:30: the rows re-sort by time, the new yellow plate enters with the fresh-row fade (200ms, opacity only), and the remark becomes "Now it has a time". A 13px muted line under the board, a polite live region, invites the press and then announces "… now leaves at 17:30."

### Task Row motion

- **Depart (the one authored motion):** on completion the title strikes through, the row slides 1.5rem right and fades (160ms, `cubic-bezier(0.7, 0, 0.84, 0)`), then its grid track collapses to zero (160ms after a 140ms hold, `cubic-bezier(0.16, 1, 0.3, 1)`) so the rows below close up.
- **Enter:** only rows created in the last 10 seconds fade in (200ms, opacity only).
- Reduced motion removes both.

### Loading motion

- **Breath:** placeholder bars wait 150ms before appearing (so a fast load never flashes them), fade in over 200ms, then breathe between full and 50% opacity on a 1.6s ease-in-out cycle. Reduced motion shows them still.

## Do's and Don'ts

### Do:

- **Do** lead every task row with a TIME cell: yellow plate when scheduled, dashed `--:--` when not.
- **Do** put every board under an Enamel Navy band with plate, condensed caps name, and a tabular count.
- **Do** divide boards and rows with 1px rules and keep them flat.
- **Do** pair every quadrant color with its numeral and name.
- **Do** set times and counts in Archivo Narrow with tabular figures, tracking no wider than 0.04em.
- **Do** keep one page scroll and 44px minimum targets.
- **Do** keep corners between 2px and 4px.
- **Do** paint active calendar blocks with the quadrant Tint and ink text, led by the numeral plate and a yellow start-time plate.
- **Do** label every deadline marker with the "deadline:" text; overdue adds the q1 wash and a triangle icon.
- **Do** set red text on a q1 wash in Due Ink.
- **Do** drop a timebox's time plate to muted once the block is past; yellow is for time still ahead or running.
- **Do** lay quadrant choices out in matrix order (1 Do / 2 Schedule; 3 Delegate / 4 Delete), each with numeral plate, condensed caps name, and hint.
- **Do** bind keyboard shortcuts to bare keys only: ignore auto-repeat, Cmd/Ctrl/Alt combinations, and keystrokes in editable fields.
- **Do** build popovers as flat framed boards: 4px corners, 1px Rule Gray frame, seams between rows, no shadow.
- **Do** give borderless fields a visible focus through their seam: Rule Gray at rest, Focus Blue while focused.
- **Do** let long-form fields grow with their content so the page scrolls, not the field or the board.
- **Do** show the app on the homepage through its own boards: real captures framed by a Board Band, sample boards in the real row anatomy.
- **Do** keep the homepage display ramp (hero, section, closing heads, 17px lede) on the homepage; app screens keep their own scale.

### Don't:

- **Don't** use Signal Yellow on tabs, clocks, focus rings, generic primary buttons, or focus and "today" highlight tints; it means committed time.
- **Don't** use red for anything but due/overdue and the Q1 signal.
- **Don't** float rows or boards on shadows; only the dragged row lifts.
- **Don't** nest scroll containers inside boards.
- **Don't** add hover lifts, scale effects, or entrance animations beyond the row depart, the fresh-row fade, the loading breath, and the brief open/close transition of overlays (popovers, menus, sheets, dialogs).
- **Don't** return to equal soft cards on gray with an indigo accent.
- **Don't** mark NOW in yellow or red; NOW is ink.
- **Don't** paint routines Q4 slate or any quadrant color.
- **Don't** set q1 as the text color on a q1 wash; it fails AA on the tint.
- **Don't** use translucent fills on cells inside a seamed `gap-px` board; the Rule Gray backing shows through. Mix opaque into Board White.
- **Don't** give popovers or menus a drop shadow or soft floating-card treatment.
- **Don't** paint Try the demo or any homepage call to action yellow; it commits no time.

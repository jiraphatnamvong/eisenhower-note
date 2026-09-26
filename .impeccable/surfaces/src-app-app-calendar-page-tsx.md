---
version: 1
slug: "src-app-app-calendar-page-tsx"
primary_target: "src/app/(app)/calendar/page.tsx"
related_targets: ["src/components/calendar"]
---

## Scope

Calendar page (`/calendar`): Week (primary), Day, Month views. Mode: Operate. World inherited from DESIGN.md (Departure Board) — no identity change. Features frozen: FR-C1 views, FR-C3 deadline markers (text "deadline: <title>"), D10 side-by-side lanes, D11 unlink ✕ / muted done / hollow archived, block button name "Scheduled block: <title>", time range text "H:MM–H:MM", toolbar Previous/Today/Next, view radios, title "Week N · …". Scheduling stays in the picker (no drag onto the grid).

Jobs (user, 2026-09-26): check deadlines, see what's next today, plan the week. Pain: can't see "now"; looks generic.

## Direction contract

THESIS: The week is a departures hall: seven day boards list each day's committed times at a glance, and the chosen day opens below as one large timetable with a live NOW line. Refuses the category default: a 7×24 grid of mostly empty cells with a thin today tint.

OWN-WORLD: DESIGN.md unchanged — navy bands, square plates, 1px seams, Archivo/Archivo Narrow, yellow only on committed-time plates (block start times), red only for due/overdue, quadrant fills on blocks. NOW is ink (foreground) with a navy time plate, never yellow or red.

STORY: The user sees the week's load per day (count, hours bar by quadrant, due marks), the next departure today ("NEXT 09:00 · title · in 1h 48m"), today's deadlines, and today's blocks on a real time axis; clicking a day board swaps the timetable.

FIRST VIEWPORT: 1440×900 Week: toolbar (title, prev/today/next, Day/Week/Month). Seven equal day boards in a row (band: weekday + date plate; up to 3 rows of yellow start-time chip + title; footer: hours bar + due mark), selected board outlined, today marked. Under it a navy NOW band (clock · next departure · due-today count), a Due row of deadline plates for the focused day, then the focused day's 24h timeline (auto-scrolled to now) filling the rest, blocks in quadrant fills with lanes.

FORM: Surface structure "Week Strip + Today's Timetable", grounded list position 5 (dealt lead); seed key 1fa42b7e. Signature: the day-board strip → timetable swap; saving in the picker focuses the scheduled day. Motion: none beyond state change; NOW line updates each minute.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

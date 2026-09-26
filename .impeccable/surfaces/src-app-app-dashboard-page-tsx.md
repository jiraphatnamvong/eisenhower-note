---
version: 1
slug: "src-app-app-dashboard-page-tsx"
primary_target: "src/app/(app)/dashboard/page.tsx"
related_targets: ["src/components/dashboard"]
---

## Scope

Dashboard page (`/dashboard`, `/review` redirects here). Mode: Operate. World inherited from DESIGN.md (Departure Board). Features frozen — exactly three modules: Due & overdue (overdue + next 7 days with deadlines, grouped by day), Today at a glance (today's timeboxes + routine check-offs), Export & backup (JSON / Markdown / ICS download, JSON import). Frozen names/text: h2 "Due & overdue", "Today at a glance"; h3 "Overdue"; group label text "Today" (must be unique on the page); "Nothing due this week"; /Nothing scheduled today/; time range "H:MM–H:MM"; block title appears once; checkbox 'Mark "<title>" done today'; buttons "JSON", "Markdown", "Calendar (.ics)" (exact).

User (2026-09-26): opens it at end of day; due & overdue must hit first.

## Direction contract

THESIS: The end-of-day shutdown reads down one rail: what slipped, what's due today, what's coming — with today's plan and routines beside it. Refuses the category default: a stack of equal rounded cards with small caps headings.

OWN-WORLD: DESIGN.md unchanged — navy bands, square plates, 1px seams, Archivo/Archivo Narrow, yellow only on committed-time plates, red only for due/overdue (the rail's overdue segment and stop), ink NOW, routines neutral with a Repeat icon.

STORY: The user sees how many things slipped (red stop at the top of the rail), what's due today and in the coming days (day stops with deadline rows, quadrant plates), which of today's timeboxes are past vs still ahead (NOW divider), and which routines are still unticked (N of M done) — then optionally backs up.

FIRST VIEWPORT: 1440×900: page title "Dashboard" with today's date. Left ~2/3: "Due & overdue" board — navy band with count; body is a vertical ink rail with square stops: red OVERDUE stop and red rail segment, then Today (navy date plate), Tomorrow, named days, each stop followed by its rows (quadrant plate · title · date/quadrant). Right ~1/3: "Today at a glance" board — timebox rows with time plates (yellow ahead, muted past), an ink NOW divider, then Routines with "N of M done" and 44px checkbox rows. Footer: quiet Export & backup row.

FORM: Surface structure "Deadline Rail", grounded list position 6 (dealt lead); seed key a9b24b38. Signature: the rail (overdue segment in red, day stops as plates). Motion: none beyond state; NOW divider updates each minute.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

---
version: 1
slug: "src-app-triage-page-tsx"
primary_target: "src/app/triage/page.tsx"
related_targets: ["src/components/triage"]
---

## Scope

Triage mode (`/triage`, full-screen, outside the app shell). Mode: Operate. World inherited from DESIGN.md (Departure Board). FR-M4 frozen: one inbox item at a time (oldest first), keys 1–4 assign Q1–Q4, Esc exits to `/`, mobile uses four large buttons, count visible ("N remaining"), clean exit when empty ("Inbox zero" + "Back to workspace" link), "Exit triage" link. Button text contains the literal quadrant names in caps (DO / SCHEDULE / DELEGATE / DELETE). Narrow, precisely specified surface: designed directly inside the world (no concept roll), user asked Claude to take the lead (2026-09-26).

## Direction contract

THESIS: A sorting desk: one task on the board, four platforms to send it to, laid out as the matrix itself. Refuses the category default: a dark modal with a floating card and four colored pills.

OWN-WORLD: DESIGN.md unchanged — navy band, square numeral plates, 1px seams, Archivo/Archivo Narrow, theme-aware ground, red only for due/overdue (task remarks), no yellow (nothing here commits a time), color never alone (plate numeral + name + key hint on every choice).

STORY: The user sees how many are left, reads one task at full size with its deadline/estimate, and sends it with one key or tap; the next task arrives; at zero the desk says "Inbox zero" and offers the way back.

FIRST VIEWPORT: 1440×900: full-width navy band (brand mark, TRIAGE, "N remaining", exit ✕). Centered column (~40rem): the task as one large board row (title 1.75rem, remarks line), then a 2×2 grid of choice boards in matrix order (1 Do / 2 Schedule; 3 Delegate / 4 Delete), each with a large quadrant plate, name in condensed caps, hint, and a key cap "1". Footer hint: "Press 1–4 to sort · Esc to exit" (desktop only).

FORM: Narrow surface in an established world; no seed roll (precisely specified FR-M4 screen). Motion: the incoming task fades in once per task (opacity only).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

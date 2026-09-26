---
version: 1
slug: "src-app-app-notes-page-tsx"
primary_target: "src/app/(app)/notes/page.tsx"
related_targets: ["src/components/notes"]
---

## Scope

Notes page (`/notes`, deep link `?note=<id>` from the palette). Mode: Operate. World inherited from DESIGN.md (Departure Board). Features frozen (FR-N1 standalone notes): list of notes, New note, edit title + markdown body with 800ms autosave and "Saving…/Saved" state, delete with confirmation ("Delete this note?", confirm "Delete"), empty state ("No notes yet — capture a thought." + New note). Frozen names: button "New note"; fields "Note title", "Note content"; text "Saved"; each note in the list is a button named by its title; "Delete note".

User (2026-09-26): quick scratch + reference notes, fewer than 10. Locked layout: "Full-Width Editor" (seed b3e265b5, dealt lead).

## Direction contract

THESIS: The page is one wide writing board; the band is the only chrome — switch notes, start one, see it saved, bin it. Refuses the category default: a two-pane list/editor with a gray sidebar and a "Select a note" void.

OWN-WORLD: DESIGN.md unchanged — board with navy band (outlined plate with a note line icon, condensed caps), 1px seams, Archivo/Archivo Narrow, no yellow (nothing commits a time), red only on the destructive confirm, near-square corners.

STORY: The user lands in their most recent note ready to type; the band's switcher shows every note (title, date, first line) in one click; New note starts a blank one in place; "Saved" confirms autosave; delete asks first.

FIRST VIEWPORT: 1440×900: under the app header, one board (max ~56rem, centered, filling the height). Its navy band: note plate, the current title as a switcher trigger with chevron and "N notes" count, then (right) "Saved", a "New note" button, and a delete icon button. Body: the title field in large Archivo (1.75rem), a seam, then the markdown body in a ~70ch reading measure at 16px. Phones: same board edge to edge; New note collapses to its icon (name kept for AT).

FORM: Surface structure "Full-Width Editor", grounded list position 7 (dealt lead); seed key b3e265b5. Signature: the switcher in the band (popover listing all notes, current marked). Motion: none beyond the popover's open.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

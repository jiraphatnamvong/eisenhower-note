# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary user: the product's owner — one person using this as a **personal tool** (confirmed 2026-09-18). Design decisions optimize for the **overwhelmed knowledge worker** profile: desktop at work, phone on the go; needs to see what to drop and protect focus time. The three doc personas (knowledge worker, student, freelancer) remain reference, but the app itself serves no general public audience at this stage.

Secondary audience (since 2026-12): **visitors to the public homepage** — everyday people (and recruiters) deciding whether the app is worth a try. They get a plain product page in everyday words, no engineering details, and a one-click guest demo instead of a sign-up wall.

## Product Purpose

Combines two tools into one workflow: an **Eisenhower Matrix** (sort tasks urgent × important) and a **calendar** (commit tasks to real time slots). The connection — give a task in a quadrant a time slot on the calendar (timeboxing) — is the core value: priorities without scheduled time don't get done.

Solves: endless capture without deciding (inbox + fast triage), important-not-urgent work never getting scheduled (timeboxing from the task), firefighting over prevention (Q1 overload warning, due & overdue radar), context separated from tasks (rich markdown notes).

Success is measurable: capture < 3s, triage < 3s, timebox in a few taps, identical behavior on desktop and mobile.

## Positioning

Single-user and opinionated: no collaboration, no project-management sprawl, no external calendar sync (export only). Four focused pages (Matrix, Notes, Calendar, Dashboard) instead of one crowded workspace (since v1.1, 2026-09). Timeboxing is explicit — a date plus start/end times picked from the task, creating a block on the calendar — chosen over drag-to-calendar for clarity.

## Operating Context

Daily rituals: dump thoughts into the inbox, fast triage (keyboard on desktop, one-tap on phone), schedule tasks by setting start/end times, jot free-form notes, check off routines per day. The dashboard answers "what needs attention right now" (due & overdue, today's schedule and routines). Used on desktop and phone browsers; requires an internet connection (offline deferred by design); changes on one device appear on the others within seconds.

## Capabilities and Constraints

Shipped v1.9 (https://eisenhower-note.vercel.app, 2026-12-20): a public homepage at / and a one-click guest demo (also at /demo, deleted after 7 days) for visitors, the workspace at /matrix; inbox capture, quadrant matrix with drag-to-sort and manual reorder, triage mode, schedule picker creating calendar blocks (24h axis, daily/weekly recurring, ending when their task is done), routines ticked off per day (End routine keeps their history, Reopen can resume them), markdown task notes and a standalone Notes page (Preview, LaTeX math), Thai text in Noto Sans Thai, deadlines, status dashboard (due & overdue, today), JSON/Markdown/ICS export and a restore-only JSON import, live sync, email + password auth. Not built: tags, Google sign-in, a weekly review (dropped), scheduling directly on the calendar (postponed). Exact behaviour and limits: `docs/SPEC.md`. Stack: Next.js App Router + Supabase (Postgres, RLS, realtime) + TanStack Query + dnd-kit + Tailwind/shadcn. Terminology: Inbox (quadrant 0), Q1–Q4, timebox / slot / block, routine, End routine.

## Brand Commitments

None binding (confirmed 2026-09-18): the name "Eisenhower Note", the current Departure Board look (`DESIGN.md`), and any visual identity are all open to change if design improves.

## Evidence on Hand

`docs/SPEC.md` (what the app can and can't do), `docs/HISTORY.md` (what changed when, and what was dropped or postponed), `docs/ARCHITECTURE.md` (architecture), root `DESIGN.md` (visual design system), `prototype/` (early static mockups), e2e suite as behavioral spec. No user testimonials, metrics, or external proof exist — future work must not fabricate any.

## Product Principles

1. **Speed of capture and triage beats completeness** — seconds, one gesture, no required fields.
2. **A priority without a time slot is a wish** — every design decision should shorten the path from quadrant to calendar.
3. **Calm by default** — the user is already overwhelmed; the UI must lower cognitive load, never add to it.
4. **Phone is a first-class surface** — same power, touch-appropriate gestures, no cramped boxes.
5. **Keyboard is not optional** — full task flow without a mouse.

## Accessibility & Inclusion

Keyboard-complete drag-and-drop and axe-checked e2e (`e2e/a11y.spec.ts`) are existing commitments; touch targets follow the ≥44px convention (`min-h-11`). Keep both as floors for any redesign.

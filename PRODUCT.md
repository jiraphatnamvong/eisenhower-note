# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary user: the product's owner — one person using this as a **personal tool** (confirmed 2026-09-18). Design decisions optimize for the **overwhelmed knowledge worker** profile: desktop at work, phone on the go; needs to see what to drop and protect focus time. The three doc personas (knowledge worker, student, freelancer) remain reference, but there is no general public audience to satisfy at this stage.

## Product Purpose

Combines two tools into one workflow: an **Eisenhower Matrix** (sort tasks urgent × important) and a **calendar** (commit tasks to real time slots). The connection — drag a task from a quadrant onto the calendar to timebox it — is the core value: priorities without scheduled time don't get done.

Solves: endless capture without deciding (inbox + fast triage), important-not-urgent work never getting scheduled (drag-to-timebox, Q2 Focus Score), firefighting over prevention (overload warnings, quadrant analytics), context separated from tasks (rich markdown notes).

Success is measurable: capture < 3s, triage < 3s, timebox in one drag / two taps, identical behavior on desktop and mobile.

## Positioning

Single-user and opinionated: no collaboration, no project-management sprawl, no external calendar sync in v1. Four focused pages (Matrix, Notes, Calendar, Dashboard) instead of one crowded workspace (v2, 2026-09). Timeboxing is explicit — start/end times on the task — chosen over drag-to-calendar for clarity.

## Operating Context

Daily rituals: dump thoughts into the inbox, fast triage (keyboard on desktop, one-tap on phone), schedule tasks by setting start/end times, jot free-form notes, check off routines per day. The dashboard answers "what needs attention right now" (due & overdue, today's schedule and routines). Used on desktop and phone browsers; requires an internet connection in v1 (offline deferred by design).

## Capabilities and Constraints

Shipped v1.0 (https://eisenhower-note.vercel.app; v1.1 on 2026-09-26 adds the four-page split and the Departure Board redesign): inbox capture, quadrant matrix with manual reorder, drag-to-timebox calendar (24h axis, daily/weekly recurring blocks), routines with per-day check-off, markdown notes, tags, deadlines, triage mode, weekly review, JSON/Markdown export, email auth. Stack: Next.js App Router + Supabase (Postgres, RLS, realtime) + TanStack Query + dnd-kit + Tailwind/shadcn. Terminology: Inbox (quadrant 0), Q1–Q4, timebox, routine, block, Q2 Focus Score.

## Brand Commitments

None binding (confirmed 2026-09-18): the name "Eisenhower Note", the current zinc/shadcn look, and any visual identity are all open to change if design improves.

## Evidence on Hand

`docs/REQUIREMENTS.md` (FR/NFR/D-numbered decisions), `docs/ARCHITECTURE.md` (architecture, ADRs), root `DESIGN.md` (visual design system), `prototype/` (early static mockups), e2e suite as behavioral spec. No user testimonials, metrics, or external proof exist — future work must not fabricate any.

## Product Principles

1. **Speed of capture and triage beats completeness** — seconds, one gesture, no required fields.
2. **A priority without a time slot is a wish** — every design decision should shorten the path from quadrant to calendar.
3. **Calm by default** — the user is already overwhelmed; the UI must lower cognitive load, never add to it.
4. **Phone is a first-class surface** — same power, touch-appropriate gestures, no cramped boxes.
5. **Keyboard is not optional** — full task flow without a mouse.

## Accessibility & Inclusion

Keyboard-complete DnD (NFR-4) and axe-checked e2e (`e2e/a11y.spec.ts`) are existing commitments; touch targets follow the ≥44px convention (`min-h-11`). Keep both as floors for any redesign.

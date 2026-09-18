import { addDays, format } from "date-fns";

import type { Block, Note, Task, TaskCompletion, Tag } from "@/lib/data";
import { expandBlocks } from "@/lib/calendar";
import { QUADRANTS } from "@/lib/quadrants";

// FR-P1 / FR-C6: pure export builders. Data fetching lives in
// src/lib/data/export.ts; everything here is testable without Supabase.

export interface ExportPayload {
  version: 1;
  exported_at: string;
  tasks: Task[];
  scheduled_blocks: Block[];
  task_completions: TaskCompletion[];
  tags: Tag[];
  notes: Note[];
}

export function buildExportPayload(
  tasks: Task[],
  blocks: Block[],
  completions: TaskCompletion[],
  tags: Tag[],
  notes: Note[],
  now = new Date(),
): ExportPayload {
  return {
    version: 1,
    exported_at: now.toISOString(),
    tasks,
    scheduled_blocks: blocks,
    task_completions: completions,
    tags,
    notes,
  };
}

/* ── Markdown (human-readable) ─────────────────────────────────── */

export function buildMarkdown(
  tasks: Task[],
  blocks: Block[],
  notes: Note[],
  now = new Date(),
): string {
  const tasksById = new Map(tasks.map((t) => [t.id, t]));
  // Scheduled times shown for the 4 weeks around now.
  const occurrences = expandBlocks(
    blocks,
    addDays(now, -7),
    addDays(now, 21),
    tasksById,
  );
  const slotsByTask = new Map<string, string[]>();
  for (const occ of occurrences) {
    const label = format(occ.occurrenceStart, "EEE MMM d, H:mm");
    slotsByTask.set(occ.task_id, [
      ...(slotsByTask.get(occ.task_id) ?? []),
      label,
    ]);
  }

  const lines: string[] = [
    `# Eisenhower Note export — ${format(now, "MMM d, yyyy")}`,
    "",
  ];

  const groups: { label: string; quadrant: number }[] = [
    { label: "Inbox", quadrant: 0 },
    ...QUADRANTS.map((q) => ({
      label: `Q${q.id} · ${q.label}`,
      quadrant: q.id,
    })),
  ];

  for (const group of groups) {
    const groupTasks = tasks.filter((t) => t.quadrant === group.quadrant);
    lines.push(`## ${group.label} (${groupTasks.length})`, "");
    if (groupTasks.length === 0) lines.push("_empty_", "");
    for (const t of groupTasks) {
      const box =
        t.status === "done" || t.status === "archived" ? "[x]" : "[ ]";
      const meta: string[] = [];
      if (t.type === "routine") meta.push(`repeats ${t.repeats}`);
      if (t.status === "archived") meta.push("archived");
      if (t.deadline) meta.push(`deadline ${t.deadline}`);
      if (t.est_minutes) meta.push(`est. ${t.est_minutes}m`);
      const slots = slotsByTask.get(t.id);
      if (slots?.length) meta.push(`scheduled: ${slots.join(", ")}`);
      lines.push(
        `- ${box} ${t.title}${meta.length ? ` — _${meta.join(" · ")}_` : ""}`,
      );
      if (t.notes_md) {
        for (const noteLine of t.notes_md.split("\n")) {
          lines.push(`  ${noteLine}`);
        }
      }
    }
    lines.push("");
  }

  lines.push(`## Notes (${notes.length})`, "");
  if (notes.length === 0) lines.push("_empty_", "");
  for (const note of notes) {
    lines.push(`### ${note.title.trim() || "Untitled note"}`, "");
    if (note.content_md) lines.push(note.content_md, "");
  }

  return lines.join("\n");
}

/* ── ICS (RFC 5545 subset) ─────────────────────────────────────── */

function icsDate(d: Date): string {
  return d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

function icsEscape(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Fold content lines at 75 octets (RFC 5545 §3.1). */
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join("\r\n");
}

/**
 * VEVENTs for one-off blocks in [from, from+5w) plus every recurring series
 * as RRULE:FREQ=DAILY/WEEKLY (Google/Apple Calendar compatible, FR-C6).
 */
export function buildIcs(
  blocks: Block[],
  tasksById: Map<string, Task>,
  from = new Date(),
  stamp = new Date(),
): string {
  const until = addDays(from, 35);
  const events: string[] = [];

  for (const block of blocks) {
    const start = new Date(block.start_at);
    if (block.recurrence === "none" && (start < from || start >= until)) {
      continue;
    }
    const task = tasksById.get(block.task_id);
    const summary = task?.title ?? "Task";
    const description = task
      ? `Eisenhower Note — Q${task.quadrant}${task.status !== "open" && task.status !== "in_progress" ? ` (${task.status})` : ""}`
      : "Eisenhower Note";

    const lines = [
      "BEGIN:VEVENT",
      `UID:${block.id}@eisenhower-note`,
      `DTSTAMP:${icsDate(stamp)}`,
      `DTSTART:${icsDate(start)}`,
      `DTEND:${icsDate(new Date(block.end_at))}`,
      `SUMMARY:${icsEscape(summary)}`,
      `DESCRIPTION:${icsEscape(description)}`,
    ];
    if (block.recurrence !== "none") {
      lines.push(
        `RRULE:FREQ=${block.recurrence === "daily" ? "DAILY" : "WEEKLY"}`,
      );
    }
    lines.push("END:VEVENT");
    events.push(lines.map(fold).join("\r\n"));
  }

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Eisenhower Note//EN",
    "CALSCALE:GREGORIAN",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

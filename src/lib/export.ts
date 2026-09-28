import { addDays, format, startOfWeek } from "date-fns";

import type { Block, Note, Task, TaskCompletion } from "@/lib/data";
import { expandBlocks } from "@/lib/calendar";
import { QUADRANTS } from "@/lib/quadrants";
import { isRoutine } from "@/lib/routines";

// Pure export builders. Data fetching lives in src/lib/data/export.ts;
// everything here is testable without Supabase.

/**
 * The JSON backup. Version 2 (v1.2): no task `type` (a routine is a task
 * that repeats), no tags, blocks carry `repeat_until`. Import still reads
 * version 1 files (the database function `import_backup` maps them).
 */
export interface ExportPayload {
  version: 2;
  exported_at: string;
  tasks: Task[];
  scheduled_blocks: Block[];
  task_completions: TaskCompletion[];
  notes: Note[];
}

export function buildExportPayload(
  tasks: Task[],
  blocks: Block[],
  completions: TaskCompletion[],
  notes: Note[],
  now = new Date(),
): ExportPayload {
  return {
    version: 2,
    exported_at: now.toISOString(),
    tasks,
    scheduled_blocks: blocks,
    task_completions: completions,
    notes,
  };
}

/** What `import_backup` reports: rows added and rows already there. */
export type ImportResult = Record<
  "tasks" | "scheduled_blocks" | "task_completions" | "notes",
  { added: number; skipped: number }
>;

const IMPORT_NOUNS: [keyof ImportResult, string, string][] = [
  ["tasks", "task", "tasks"],
  ["scheduled_blocks", "slot", "slots"],
  ["task_completions", "check-off", "check-offs"],
  ["notes", "note", "notes"],
];

/** "Added 3 tasks and 1 note. 40 items were already here." */
export function describeImport(result: ImportResult): string {
  const parts = IMPORT_NOUNS.filter(([key]) => result[key].added > 0).map(
    ([key, one, many]) =>
      `${result[key].added} ${result[key].added === 1 ? one : many}`,
  );
  const skipped = IMPORT_NOUNS.reduce((n, [key]) => n + result[key].skipped, 0);
  const added =
    parts.length === 0
      ? "Nothing new to add"
      : `Added ${parts.slice(0, -1).join(", ")}${parts.length > 1 ? " and " : ""}${parts.at(-1)}`;
  const already =
    skipped === 0
      ? ""
      : ` ${skipped} ${skipped === 1 ? "item was" : "items were"} already here or had no matching task.`;
  return `${added}.${already}`;
}

/* ── Markdown (human-readable) ─────────────────────────────────── */

export function buildMarkdown(
  tasks: Task[],
  blocks: Block[],
  notes: Note[],
  now = new Date(),
): string {
  // Scheduled times shown for the 4 weeks around now.
  const occurrences = expandBlocks(blocks, addDays(now, -7), addDays(now, 21));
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
      const box = t.status === "done" ? "[x]" : "[ ]";
      const meta: string[] = [];
      if (isRoutine(t)) meta.push(`repeats ${t.repeats}`);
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

/** Floating local time (RFC 5545 §3.3.5 form #1): no zone, no "Z". */
function icsLocal(d: Date): string {
  return format(d, "yyyyMMdd'T'HHmmss");
}

/**
 * The calendar file: one-off blocks from this week's Monday through the next
 * 4 weeks, plus every series as RRULE:FREQ=DAILY/WEEKLY, ending at its
 * `repeat_until` when it has one.
 *
 * Times are written as local wall-clock time with X-WR-TIMEZONE naming the
 * zone, so a weekly 9:00 slot stays at 9:00 across daylight-saving changes
 * (UTC times would shift it by an hour). Google and Apple Calendar read
 * X-WR-TIMEZONE; other apps use the device's zone.
 */
export function buildIcs(
  blocks: Block[],
  tasksById: Map<string, Task>,
  now = new Date(),
  stamp = new Date(),
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
): string {
  const from = startOfWeek(now, { weekStartsOn: 1 });
  const until = addDays(from, 35);
  const events: string[] = [];

  for (const block of blocks) {
    const start = new Date(block.start_at);
    const end = new Date(block.end_at);
    const repeatUntil = block.repeat_until
      ? new Date(block.repeat_until)
      : null;
    if (block.recurrence === "none") {
      if (start < from || start >= until) continue;
    } else if (repeatUntil && repeatUntil <= start) {
      continue; // ended before its first occurrence
    }
    const task = tasksById.get(block.task_id);
    const summary = task?.title ?? "Task";
    const description = task
      ? `Eisenhower Note — Q${task.quadrant}${task.status === "done" ? " (done)" : ""}`
      : "Eisenhower Note";

    const lines = [
      "BEGIN:VEVENT",
      `UID:${block.id}@eisenhower-note`,
      `DTSTAMP:${icsDate(stamp)}`,
      `DTSTART:${icsLocal(start)}`,
      `DTEND:${icsLocal(end)}`,
      `SUMMARY:${icsEscape(summary)}`,
      `DESCRIPTION:${icsEscape(description)}`,
    ];
    if (block.recurrence !== "none") {
      const freq = block.recurrence === "daily" ? "DAILY" : "WEEKLY";
      // UNTIL is inclusive and must be floating too when DTSTART is.
      lines.push(
        repeatUntil
          ? `RRULE:FREQ=${freq};UNTIL=${icsLocal(new Date(repeatUntil.getTime() - 1000))}`
          : `RRULE:FREQ=${freq}`,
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
    `X-WR-TIMEZONE:${timeZone}`,
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

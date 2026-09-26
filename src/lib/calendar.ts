import {
  addDays,
  addWeeks,
  differenceInCalendarDays,
  differenceInCalendarWeeks,
  isSameDay,
  startOfDay,
} from "date-fns";

import type { Block, Task } from "@/lib/data";

// Time-axis constants for the custom week/day grid (ADR-001).
export const HOUR_START = 0; // 0:00 — full 24-hour axis
export const HOUR_END = 24; // 24:00
export const PX_PER_HOUR = 56; // matches h-14 rows
export const SNAP_MINUTES = 30;

export const GRID_HOURS: number[] = Array.from(
  { length: HOUR_END - HOUR_START },
  (_, i) => HOUR_START + i,
);

const PX_PER_MINUTE = PX_PER_HOUR / 60;

/** Round a date to the nearest SNAP_MINUTES boundary. */
export function snapToInterval(
  date: Date,
  intervalMin: number = SNAP_MINUTES,
): Date {
  const ms = intervalMin * 60_000;
  return new Date(Math.round(date.getTime() / ms) * ms);
}

/** Vertical position of a block inside the time axis, clamped into view. */
export function blockGeometry(
  start: Date,
  end: Date,
): { top: number; height: number } {
  const axisMinutes = (HOUR_END - HOUR_START) * 60;
  const wall = (d: Date) => (d.getHours() - HOUR_START) * 60 + d.getMinutes();
  const startMin = Math.min(
    Math.max(wall(start), 0),
    axisMinutes - SNAP_MINUTES,
  );
  // An end at/after midnight (00:00 next day) must map to the axis end,
  // not to wall-clock 0.
  let endMin = wall(end);
  if (end.getTime() > start.getTime() && endMin <= wall(start)) {
    endMin += 24 * 60;
  }
  endMin = Math.min(Math.max(endMin, 0), axisMinutes);
  const durationMin = Math.max(endMin - startMin, SNAP_MINUTES);
  return {
    top: startMin * PX_PER_MINUTE,
    height: durationMin * PX_PER_MINUTE,
  };
}

/** A block as shown on the grid: recurring blocks expand to occurrences. */
export interface ExpandedBlock extends Block {
  occurrenceStart: Date;
  occurrenceEnd: Date;
  recurring: boolean;
}

/**
 * Expand blocks (incl. daily/weekly recurrence, FR-C5) into the occurrences
 * visible in [rangeStart, rangeEnd). date-fns day/week arithmetic keeps
 * local wall-clock time across DST changes.
 *
 * D11/D12: when the linked task is done/archived, a recurring series stops
 * projecting at the task's `updated_at` (the done/archive moment) — past
 * occurrences still render, future ones don't. One-off blocks are never
 * affected. Pass `tasksById` to enable termination.
 */
export function expandBlocks(
  blocks: Block[],
  rangeStart: Date,
  rangeEnd: Date,
  tasksById?: Map<string, Task>,
): ExpandedBlock[] {
  const out: ExpandedBlock[] = [];

  for (const block of blocks) {
    const start = new Date(block.start_at);
    const durationMs = new Date(block.end_at).getTime() - start.getTime();

    if (block.recurrence === "none") {
      if (start < rangeEnd && new Date(block.end_at) > rangeStart) {
        out.push({
          ...block,
          occurrenceStart: start,
          occurrenceEnd: new Date(block.end_at),
          recurring: false,
        });
      }
      continue;
    }

    let effectiveEnd = rangeEnd;
    const task = tasksById?.get(block.task_id);
    if (task && (task.status === "done" || task.status === "archived")) {
      const stop = new Date(task.updated_at);
      if (stop < effectiveEnd) effectiveEnd = stop;
    }

    let occurrence = start;
    if (occurrence < rangeStart) {
      occurrence =
        block.recurrence === "daily"
          ? addDays(start, differenceInCalendarDays(rangeStart, start))
          : addWeeks(
              start,
              differenceInCalendarWeeks(rangeStart, start, {
                weekStartsOn: start.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6,
              }),
            );
      if (occurrence < rangeStart) {
        occurrence =
          block.recurrence === "daily"
            ? addDays(occurrence, 1)
            : addWeeks(occurrence, 1);
      }
    }

    while (occurrence < effectiveEnd) {
      out.push({
        ...block,
        occurrenceStart: occurrence,
        occurrenceEnd: new Date(occurrence.getTime() + durationMs),
        recurring: true,
      });
      occurrence =
        block.recurrence === "daily"
          ? addDays(occurrence, 1)
          : addWeeks(occurrence, 1);
    }
  }

  return out.sort(
    (a, b) => a.occurrenceStart.getTime() - b.occurrenceStart.getTime(),
  );
}

/** D11: how a block looks, derived from its task's status + completion. */
export type BlockDisplayState = "active" | "done" | "archived";

export function blockDisplayState(
  task: Task | undefined,
  occurrenceCompleted: boolean,
): BlockDisplayState {
  if (task?.status === "archived") return "archived";
  if (task?.status === "done" || occurrenceCompleted) return "done";
  return "active";
}

/** D10: lane assignment for overlapping blocks (Google Calendar style). */
export interface LaneLayout {
  block: ExpandedBlock;
  /** 0-based lane within the cluster. */
  lane: number;
  /** Total lanes in the cluster (block width = 100/lanes %). */
  lanes: number;
}

/**
 * Interval-graph lane packing. Blocks are sorted by start (longer first on
 * ties) and swept left to right; a cluster grows while blocks overlap its
 * running max end. Within a cluster each block takes the first lane whose
 * previous occupant has ended, else a new lane. Lane count = lanes the
 * cluster actually needed.
 */
export function layoutLanes(blocks: ExpandedBlock[]): LaneLayout[] {
  const sorted = [...blocks].sort(
    (a, b) =>
      a.occurrenceStart.getTime() - b.occurrenceStart.getTime() ||
      b.occurrenceEnd.getTime() - a.occurrenceEnd.getTime(),
  );

  const out: LaneLayout[] = [];
  let cluster: LaneLayout[] = [];
  let laneEnds: number[] = [];
  let clusterMaxEnd = Number.NEGATIVE_INFINITY;

  const flushCluster = () => {
    for (const item of cluster) item.lanes = laneEnds.length;
    out.push(...cluster);
    cluster = [];
    laneEnds = [];
    clusterMaxEnd = Number.NEGATIVE_INFINITY;
  };

  for (const block of sorted) {
    const start = block.occurrenceStart.getTime();
    const end = block.occurrenceEnd.getTime();
    if (cluster.length > 0 && start >= clusterMaxEnd) flushCluster();

    let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    clusterMaxEnd = Math.max(clusterMaxEnd, end);
    cluster.push({ block, lane, lanes: 1 });
  }
  flushCluster();

  return out;
}

/** "9:00" axis label. */
export function hourLabel(hour: number): string {
  return `${hour}:00`;
}

/** "9:00–10:30" range label for a block. */
export function blockTimeRange(start: Date, end: Date): string {
  const fmt = (d: Date) =>
    `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
  return `${fmt(start)}–${fmt(end)}`;
}

/**
 * Short badge text for a task's next scheduled slot (e.g. "Tue 9:00"), or
 * null when unscheduled. "Next" means the first occurrence at/after today —
 * a recurring block whose slot already passed this week rolls to the next
 * one (hence the 14-day expansion). A one-off block from earlier this week
 * still shows its (past) slot rather than vanishing.
 */
export function scheduledLabel(
  taskId: string,
  blocks: Block[],
  rangeStart: Date,
  now: Date = new Date(),
): string | null {
  return scheduledLabels(blocks, rangeStart, now).get(taskId) ?? null;
}

/** `scheduledLabel` for every task at once: one expansion of the blocks
 *  instead of one per task (the matrix renders a row per task). */
export function scheduledLabels(
  blocks: Block[],
  rangeStart: Date,
  now: Date = new Date(),
): Map<string, string> {
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const first = new Map<string, ExpandedBlock>();
  const next = new Map<string, ExpandedBlock>();
  for (const b of expandBlocks(blocks, rangeStart, addDays(rangeStart, 14))) {
    if (!first.has(b.task_id)) first.set(b.task_id, b);
    if (!next.has(b.task_id) && b.occurrenceStart >= todayStart) {
      next.set(b.task_id, b);
    }
  }
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const labels = new Map<string, string>();
  for (const [taskId, b] of first) {
    const d = (next.get(taskId) ?? b).occurrenceStart;
    const minutes = String(d.getMinutes()).padStart(2, "0");
    labels.set(taskId, `${days[d.getDay()]} ${d.getHours()}:${minutes}`);
  }
  return labels;
}

/** A task's deadline (`yyyy-MM-dd`) as local midnight. */
export function deadlineDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00`);
}

/** True when the task's deadline falls on this calendar day. */
export function isDueOn(task: Pick<Task, "deadline">, day: Date): boolean {
  return task.deadline !== null && isSameDay(deadlineDate(task.deadline), day);
}

/** An open task whose deadline was before today (FR-C3). */
export function isOverdue(
  task: Pick<Task, "deadline" | "status">,
  now: Date = new Date(),
): boolean {
  return (
    task.deadline !== null &&
    (task.status === "open" || task.status === "in_progress") &&
    deadlineDate(task.deadline) < startOfDay(now)
  );
}

/** Block occurrences that start on this calendar day (input order kept). */
export function blocksOn<T extends { occurrenceStart: Date }>(
  blocks: T[],
  day: Date,
): T[] {
  return blocks.filter((b) => isSameDay(b.occurrenceStart, day));
}

/** Length of one block occurrence in minutes. */
export function blockMinutes(block: {
  occurrenceStart: Date;
  occurrenceEnd: Date;
}): number {
  return (
    (block.occurrenceEnd.getTime() - block.occurrenceStart.getTime()) / 60_000
  );
}

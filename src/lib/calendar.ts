import {
  addDays,
  addWeeks,
  differenceInCalendarDays,
  differenceInCalendarWeeks,
  isSameDay,
  startOfDay,
} from "date-fns";

import type { Block, Task } from "@/lib/data";

// Time-axis constants for the custom week/day grid.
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
  // Round in local minutes of the day, not epoch time: in zones whose offset
  // isn't a whole number of intervals (Nepal is +5:45) epoch rounding lands
  // on :15 and :45.
  const minutes =
    date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
  const snapped = startOfDay(date);
  snapped.setHours(0, Math.round(minutes / intervalMin) * intervalMin);
  return snapped;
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
 * Expand blocks (incl. daily/weekly recurrence) into the occurrences
 * visible in [rangeStart, rangeEnd). date-fns day/week arithmetic keeps
 * local wall-clock time across DST changes.
 *
 * A series stops at its `repeat_until` (set when its task is marked done):
 * earlier occurrences still render, later ones don't.
 */
export function expandBlocks(
  blocks: Block[],
  rangeStart: Date,
  rangeEnd: Date,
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
    if (block.repeat_until) {
      const stop = new Date(block.repeat_until);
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

/** How a block looks: muted with ✓ when its task is done or this routine
 *  occurrence is checked off, otherwise active. */
export type BlockDisplayState = "active" | "done";

export function blockDisplayState(
  task: Task | undefined,
  occurrenceCompleted: boolean,
): BlockDisplayState {
  if (task?.status === "done" || occurrenceCompleted) return "done";
  return "active";
}

/** Lane assignment for overlapping blocks: side by side, like Google
 *  Calendar. */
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
 * When a block next occurs at or after `from`, or null if it never does
 * again (a past one-off, or a series that has ended).
 */
export function nextOccurrence(block: Block, from: Date): Date | null {
  const start = new Date(block.start_at);
  if (block.recurrence === "none") return start >= from ? start : null;
  // A daily or weekly series occurs within any 8-day window it spans;
  // expandBlocks also stops at repeat_until.
  const [first] = expandBlocks(
    [block],
    start > from ? start : from,
    addDays(start > from ? start : from, 8),
  );
  return first?.occurrenceStart ?? null;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** What a task's TIME plate shows: its slot as "Tue 9:00" (or "Oct 6 9:00"
 *  further out), and whether that slot has already ended unworked. */
export interface ScheduledSlot {
  label: string;
  /** A one-off slot from this week that has ended while the task is still
   *  open: no longer a commitment, so it must not look like one. */
  missed: boolean;
}

/**
 * A task's TIME plate, or null when it has no slot: its next slot that
 * hasn't ended yet, labelled "Tue 9:00" within the next 6 days and
 * "Oct 6 9:00" further out (so a weekday never means next week). With no
 * such slot, a one-off from earlier this week shows as missed rather than
 * vanishing; the latest one wins.
 *
 * `blocks` must include every block from `weekStart` onward plus all series
 * (useUpcomingBlocks), or later slots are missed.
 */
export function scheduledLabel(
  taskId: string,
  blocks: Block[],
  weekStart: Date,
  now: Date = new Date(),
): ScheduledSlot | null {
  return scheduledLabels(blocks, weekStart, now).get(taskId) ?? null;
}

/** `scheduledLabel` for every task at once (the matrix renders a row per
 *  task). */
export function scheduledLabels(
  blocks: Block[],
  weekStart: Date,
  now: Date = new Date(),
): Map<string, ScheduledSlot> {
  const todayStart = startOfDay(now);
  const upcoming = new Map<string, Date>();
  const missed = new Map<string, Date>();
  for (const block of blocks) {
    let next: Date | null;
    if (block.recurrence === "none") {
      // A one-off counts until it ends, so a slot in progress is still on.
      const start = new Date(block.start_at);
      if (new Date(block.end_at) > now) {
        next = start;
      } else {
        if (start >= weekStart) {
          const latest = missed.get(block.task_id);
          if (!latest || start > latest) missed.set(block.task_id, start);
        }
        continue;
      }
    } else {
      next = nextOccurrence(block, todayStart);
    }
    if (!next) continue;
    const current = upcoming.get(block.task_id);
    if (!current || next < current) upcoming.set(block.task_id, next);
  }

  const soon = addDays(todayStart, 7);
  const label = (d: Date) => {
    const day =
      d < soon
        ? WEEKDAYS[d.getDay()]
        : `${MONTHS[d.getMonth()]} ${d.getDate()}`;
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${day} ${d.getHours()}:${minutes}`;
  };
  const slots = new Map<string, ScheduledSlot>();
  for (const [taskId, d] of missed) {
    slots.set(taskId, { label: label(d), missed: true });
  }
  for (const [taskId, d] of upcoming) {
    slots.set(taskId, { label: label(d), missed: false });
  }
  return slots;
}

/**
 * The schedule picker's suggested slot: the next half hour (local time),
 * lasting the task's estimate or an hour. When that slot would run past (or
 * start at) midnight, it suggests tomorrow at 09:00 instead.
 */
export function defaultScheduleSlot(
  now: Date,
  estMinutes: number | null,
): { start: Date; end: Date } {
  const length = (estMinutes ?? 60) * 60_000;
  // Round up to the next :00 or :30 in local time (a time already on one
  // stays put).
  const start = new Date(now);
  start.setSeconds(0, 0);
  if (start < now || start.getMinutes() % 30 !== 0) {
    start.setMinutes(Math.floor(start.getMinutes() / 30) * 30 + 30);
  }
  const end = new Date(start.getTime() + length);
  // The picker has one date field, so the slot must end on the same day
  // (which also rules out ending at exactly midnight), and a slot that
  // would start at midnight (after 23:30) isn't a useful suggestion either.
  if (isSameDay(now, start) && isSameDay(start, end)) return { start, end };

  const tomorrow = addDays(startOfDay(now), 1);
  tomorrow.setHours(9, 0, 0, 0);
  return { start: tomorrow, end: new Date(tomorrow.getTime() + length) };
}

/** A task's deadline (`yyyy-MM-dd`) as local midnight. */
export function deadlineDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00`);
}

/** True when the task's deadline falls on this calendar day. */
export function isDueOn(task: Pick<Task, "deadline">, day: Date): boolean {
  return task.deadline !== null && isSameDay(deadlineDate(task.deadline), day);
}

/** An open task whose deadline was before today. */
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

import { addDays, addWeeks } from "date-fns";

import type { Block } from "@/lib/data";

// Rules for ending and resuming repeating blocks. The database ends a
// task's series when the task becomes done (repeat_until = that moment);
// these decide what the app offers afterwards.

/** Blocks that haven't started yet: what "Remove future blocks" removes. */
export function futureBlocks(blocks: Block[], now: Date): Block[] {
  return blocks.filter((b) => new Date(b.start_at) > now);
}

/**
 * The series to offer when a task is reopened: those that ended when the
 * task was last marked done. The database ends all of a task's series in one
 * statement, so they share one `repeat_until`; series that ended earlier were
 * already resumed (or ended) before and are left alone.
 *
 * `repeat_until` is only ever set to the moment a task was marked done, so
 * it isn't compared with the device clock (which may run a little slow).
 */
export function endedSeries(blocks: Block[]): Block[] {
  const ended = blocks.filter(
    (b) => b.recurrence !== "none" && b.repeat_until !== null,
  );
  const last = Math.max(...ended.map((b) => Date.parse(b.repeat_until!)));
  return ended.filter((b) => Date.parse(b.repeat_until!) === last);
}

/**
 * Where a resumed series starts: the first slot at or after `now` with the
 * old series' local time of day (and weekday, for weekly). Local wall-clock
 * time is kept across daylight-saving changes.
 */
export function resumeStart(
  block: Pick<Block, "start_at" | "recurrence">,
  now: Date,
): Date {
  const original = new Date(block.start_at);
  let start = new Date(now);
  start.setHours(original.getHours(), original.getMinutes(), 0, 0);
  if (block.recurrence === "weekly") {
    start = addDays(start, (original.getDay() - start.getDay() + 7) % 7);
  }
  if (start < now) {
    start =
      block.recurrence === "weekly" ? addWeeks(start, 1) : addDays(start, 1);
  }
  return start;
}

/** A block's length in minutes. */
export function blockDurationMinutes(
  block: Pick<Block, "start_at" | "end_at">,
): number {
  return Math.round(
    (new Date(block.end_at).getTime() - new Date(block.start_at).getTime()) /
      60_000,
  );
}

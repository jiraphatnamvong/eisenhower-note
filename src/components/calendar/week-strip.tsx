"use client";

import { format, isBefore, isSameDay, isToday, startOfDay } from "date-fns";
import { TriangleAlertIcon } from "lucide-react";

import type { Task } from "@/lib/data";
import { blockDisplayState, type ExpandedBlock } from "@/lib/calendar";
import { cn } from "@/lib/utils";

const VISIBLE_ENTRIES = 3;
/** A full bar = an 8-hour committed day. */
const BAR_FULL_MINUTES = 8 * 60;

// Literal classes for the Tailwind scan.
const SEGMENT: Record<number, string> = {
  0: "bg-foreground/30", // routines / inbox — not Delete work
  1: "bg-q1",
  2: "bg-q2",
  3: "bg-q3",
  4: "bg-q4",
};

/**
 * The week as seven day boards: each lists its committed start times, its
 * hours-committed bar (by quadrant), and its deadlines. Choosing a board
 * opens that day as the timetable below.
 */
export function WeekStrip({
  days,
  focus,
  blocks,
  deadlineTasks,
  tasksById,
  onSelect,
}: {
  days: Date[];
  focus: Date;
  blocks: ExpandedBlock[];
  deadlineTasks: Task[];
  tasksById: Map<string, Task>;
  onSelect: (day: Date) => void;
}) {
  return (
    <div className="shrink-0 border-b px-3 py-3 sm:px-4">
      <div className="flex snap-x [scrollbar-width:none] gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-7 lg:overflow-visible lg:pb-0">
        {days.map((day) => (
          <DayBoard
            key={day.toISOString()}
            day={day}
            selected={isSameDay(day, focus)}
            blocks={blocks
              .filter((b) => isSameDay(b.occurrenceStart, day))
              .sort(
                (a, b) =>
                  a.occurrenceStart.getTime() - b.occurrenceStart.getTime(),
              )}
            deadlines={deadlineTasks.filter(
              (t) =>
                t.deadline &&
                isSameDay(new Date(`${t.deadline}T00:00:00`), day),
            )}
            tasksById={tasksById}
            onSelect={() => onSelect(day)}
          />
        ))}
      </div>
    </div>
  );
}

function DayBoard({
  day,
  selected,
  blocks,
  deadlines,
  tasksById,
  onSelect,
}: {
  day: Date;
  selected: boolean;
  blocks: ExpandedBlock[];
  deadlines: Task[];
  tasksById: Map<string, Task>;
  onSelect: () => void;
}) {
  const today = isToday(day);
  const minutesByQuadrant = new Map<number, number>();
  for (const b of blocks) {
    const task = tasksById.get(b.task_id);
    const q = task?.quadrant ?? 0;
    const minutes =
      (b.occurrenceEnd.getTime() - b.occurrenceStart.getTime()) / 60_000;
    minutesByQuadrant.set(q, (minutesByQuadrant.get(q) ?? 0) + minutes);
  }
  const totalMinutes = [...minutesByQuadrant.values()].reduce(
    (a, b) => a + b,
    0,
  );
  const overdue = deadlines.some((t) =>
    isBefore(new Date(`${t.deadline}T00:00:00`), startOfDay(new Date())),
  );

  return (
    <button
      type="button"
      aria-label={`Show ${format(day, "EEEE, MMM d")}`}
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "bg-card focus-visible:ring-ring flex w-36 shrink-0 snap-start flex-col overflow-hidden rounded-[4px] border text-left outline-offset-2 transition-[outline-color] focus-visible:ring-2 lg:w-auto",
        selected
          ? "outline-foreground outline-2 outline-solid"
          : "hover:border-foreground/30 outline-none",
      )}
    >
      <span className="bg-band text-band-foreground flex h-9 items-center gap-2 px-2.5">
        <span
          aria-hidden
          className={cn(
            "font-condensed grid size-6 place-items-center rounded-[3px] text-[15px] leading-none font-bold tabular-nums",
            today
              ? "bg-band-foreground text-band"
              : "ring-1 ring-white/40 ring-inset",
          )}
        >
          {format(day, "d")}
        </span>
        <span className="font-condensed text-[13px] font-bold tracking-[0.04em] uppercase">
          {format(day, "EEE")}
        </span>
        {today && (
          <span className="font-condensed text-band-muted text-[11px] font-semibold tracking-[0.04em] uppercase">
            Today
          </span>
        )}
        <span className="font-condensed ml-auto text-sm font-semibold tabular-nums">
          {blocks.length}
        </span>
      </span>

      <span className="flex min-h-[4.75rem] flex-col gap-1 px-2.5 py-2">
        {blocks.length === 0 ? (
          <span className="text-muted-foreground text-xs">No timeboxes</span>
        ) : (
          blocks.slice(0, VISIBLE_ENTRIES).map((b) => {
            const task = tasksById.get(b.task_id);
            const settled = blockDisplayState(task, false) !== "active";
            return (
              <span
                key={`${b.id}-${b.occurrenceStart.toISOString()}`}
                className="flex min-w-0 items-center gap-1.5 text-xs"
              >
                <span
                  className={cn(
                    "font-condensed shrink-0 rounded-[2px] px-1 text-[11px] leading-4 font-bold tabular-nums",
                    settled
                      ? "bg-muted text-muted-foreground"
                      : "bg-signal text-signal-foreground",
                  )}
                >
                  {format(b.occurrenceStart, "HH:mm")}
                </span>
                <span
                  className={cn(
                    "truncate",
                    settled && "text-muted-foreground line-through",
                  )}
                >
                  {task?.title ?? "Task"}
                </span>
              </span>
            );
          })
        )}
        {blocks.length > VISIBLE_ENTRIES && (
          <span className="text-muted-foreground text-[11px]">
            +{blocks.length - VISIBLE_ENTRIES} more
          </span>
        )}
      </span>

      <span className="mt-auto flex items-center gap-2 border-t px-2.5 py-1.5">
        <span
          aria-hidden
          className="bg-muted flex h-1.5 flex-1 overflow-hidden rounded-[1px]"
        >
          {[1, 2, 3, 4, 0].map((q) => {
            const minutes = minutesByQuadrant.get(q) ?? 0;
            if (!minutes) return null;
            return (
              <span
                key={q}
                className={SEGMENT[q]}
                style={{ width: `${(minutes / BAR_FULL_MINUTES) * 100}%` }}
              />
            );
          })}
        </span>
        <span className="font-condensed text-muted-foreground text-[11px] font-semibold tabular-nums">
          {formatMinutes(totalMinutes)}
        </span>
        {deadlines.length > 0 && (
          <span
            className={cn(
              "font-condensed inline-flex items-center gap-0.5 text-[11px] font-semibold",
              overdue ? "text-q1" : "text-foreground",
            )}
          >
            {overdue && <TriangleAlertIcon className="size-3" aria-hidden />}
            {deadlines.length} due
          </span>
        )}
      </span>
    </button>
  );
}

export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${String(m).padStart(2, "0")}m`;
}

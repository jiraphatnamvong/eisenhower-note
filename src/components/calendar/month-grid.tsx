"use client";

import {
  addDays,
  format,
  isBefore,
  isSameDay,
  isSameMonth,
  isToday,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { CheckIcon, RepeatIcon, TriangleAlertIcon } from "lucide-react";

import type { Task } from "@/lib/data";
import { blockDisplayState, type ExpandedBlock } from "@/lib/calendar";
import { quadrantById } from "@/lib/quadrants";
import { useUIStore } from "@/lib/store/ui";
import { cn } from "@/lib/utils";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const VISIBLE_MARKERS = 3;

/** Month-view block chip; mirrors the D11 status styles of the week grid. */
function MonthBlockChip({ task }: { task: Task | undefined }) {
  const display = blockDisplayState(task, false);
  const style = task ? quadrantById(task.quadrant) : undefined;

  // Never color alone: quadrant chips lead with their numeral plate;
  // routines are neutral with a line icon (never Q4 slate), inbox plain.
  const routine = task?.type === "routine";
  return (
    <span
      className={cn(
        "flex w-full min-w-0 items-center gap-1 rounded-[2px] border px-1 text-[11px] leading-[18px] font-medium",
        display === "archived"
          ? cn("border-dashed bg-transparent", style?.hollow)
          : display === "done"
            ? "bg-muted text-muted-foreground"
            : (style?.tint ?? "bg-card text-foreground"),
      )}
    >
      {display === "done" ? (
        <CheckIcon className="size-3 shrink-0" aria-hidden />
      ) : style && !routine ? (
        <span
          aria-hidden
          className={cn(
            "font-condensed grid size-3.5 shrink-0 place-items-center rounded-[2px] text-[10px] leading-none font-bold text-white",
            style.plate,
          )}
        >
          {style.id}
        </span>
      ) : routine ? (
        <RepeatIcon
          className="text-muted-foreground size-3 shrink-0"
          aria-hidden
        />
      ) : null}
      <span className="truncate">{task?.title ?? "Task"}</span>
    </span>
  );
}

/** Compact month grid: deadline markers + block dots (FR-C1, FR-C3). */
export function MonthGrid({
  anchor,
  blocks,
  deadlineTasks,
  tasksById,
}: {
  anchor: Date;
  blocks: ExpandedBlock[];
  deadlineTasks: Task[];
  tasksById: Map<string, Task>;
}) {
  const setCalendarView = useUIStore((s) => s.setCalendarView);
  const setCalendarAnchor = useUIStore((s) => s.setCalendarAnchor);

  const gridStart = startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 });
  const weeks: Date[][] = Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(gridStart, w * 7 + d)),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="bg-band text-band-foreground grid shrink-0 grid-cols-7">
        {WEEKDAY_LABELS.map((label) => (
          <div
            key={label}
            className="font-condensed py-2 text-center text-[13px] font-semibold tracking-[0.04em] uppercase"
          >
            {label}
          </div>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6">
        {weeks.flat().map((day) => {
          const dayBlocks = blocks.filter((b) =>
            isSameDay(b.occurrenceStart, day),
          );
          const dayDeadlines = deadlineTasks.filter(
            (t) =>
              t.deadline && isSameDay(new Date(`${t.deadline}T00:00:00`), day),
          );
          const markers = [
            ...dayDeadlines.map((t) => ({
              kind: "deadline" as const,
              task: t,
            })),
            ...dayBlocks.map((b) => ({ kind: "block" as const, block: b })),
          ];

          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => {
                setCalendarAnchor(day.getTime());
                setCalendarView("day");
              }}
              className={cn(
                "bg-card hover:bg-muted/70 focus-visible:ring-ring flex min-h-11 flex-col gap-0.5 border-b border-l p-1.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset nth-[7n+1]:border-l-0",
                !isSameMonth(day, anchor) && "bg-muted/60",
              )}
            >
              <span
                className={cn(
                  "font-condensed grid size-6 place-items-center rounded-[3px] text-[14px] font-bold tabular-nums",
                  isToday(day)
                    ? "bg-band text-band-foreground"
                    : isSameMonth(day, anchor)
                      ? "text-foreground"
                      : "text-muted-foreground",
                )}
              >
                {format(day, "d")}
              </span>
              {markers.slice(0, VISIBLE_MARKERS).map((m, i) =>
                m.kind === "deadline" ? (
                  <span
                    key={`d-${m.task.id}-${i}`}
                    className={cn(
                      "flex w-full min-w-0 items-center gap-1 rounded-[2px] border border-dashed px-1 text-[11px] leading-[18px]",
                      isBefore(
                        new Date(`${m.task.deadline}T00:00:00`),
                        startOfDay(new Date()),
                      ) &&
                        (m.task.status === "open" ||
                          m.task.status === "in_progress")
                        ? "border-q1/40 bg-q1/10 text-due-ink"
                        : "border-foreground/25 text-foreground",
                    )}
                  >
                    {isBefore(
                      new Date(`${m.task.deadline}T00:00:00`),
                      startOfDay(new Date()),
                    ) &&
                      (m.task.status === "open" ||
                        m.task.status === "in_progress") && (
                        <TriangleAlertIcon
                          className="size-3 shrink-0"
                          aria-hidden
                        />
                      )}
                    <span className="truncate">
                      <span className="font-condensed text-[10px] font-semibold tracking-[0.04em] uppercase opacity-80">
                        deadline:
                      </span>{" "}
                      {m.task.title}
                    </span>
                  </span>
                ) : (
                  <MonthBlockChip
                    key={`b-${m.block.id}-${m.block.occurrenceStart.toISOString()}`}
                    task={tasksById.get(m.block.task_id)}
                  />
                ),
              )}
              {markers.length > VISIBLE_MARKERS && (
                <span className="text-muted-foreground px-1 text-[11px]">
                  +{markers.length - VISIBLE_MARKERS} more
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

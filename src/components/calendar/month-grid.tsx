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
import { TriangleAlertIcon } from "lucide-react";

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

  return (
    <span
      className={cn(
        "block w-full truncate rounded px-1 text-[9px] leading-4",
        display === "archived"
          ? cn("border border-dashed bg-transparent", style?.hollow)
          : cn(
              "text-white",
              style?.dot ?? "bg-zinc-400",
              display === "done" && "opacity-60 saturate-50",
            ),
      )}
    >
      {display === "done" && "✓ "}
      {task?.title ?? "Task"}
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
      <div className="grid shrink-0 grid-cols-7 border-b">
        {WEEKDAY_LABELS.map((label) => (
          <div
            key={label}
            className="text-muted-foreground py-1.5 text-center text-[11px] font-medium tracking-wide uppercase"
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
                "border-border/60 hover:bg-muted/60 flex min-h-11 flex-col gap-0.5 border-b border-l p-1 text-left transition-colors nth-[7n+1]:border-l-0",
                !isSameMonth(day, anchor) && "opacity-40",
                isToday(day) && "bg-indigo-50/50 dark:bg-indigo-950/30",
              )}
            >
              <span
                className={cn(
                  "text-xs tabular-nums",
                  isToday(day)
                    ? "bg-primary text-primary-foreground grid size-5 place-items-center rounded-full font-semibold"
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
                      "flex w-full items-center gap-0.5 truncate rounded px-1 text-[9px] leading-4",
                      isBefore(
                        new Date(`${m.task.deadline}T00:00:00`),
                        startOfDay(new Date()),
                      ) &&
                        (m.task.status === "open" ||
                          m.task.status === "in_progress")
                        ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {isBefore(
                      new Date(`${m.task.deadline}T00:00:00`),
                      startOfDay(new Date()),
                    ) &&
                      (m.task.status === "open" ||
                        m.task.status === "in_progress") && (
                        <TriangleAlertIcon
                          className="size-2 shrink-0"
                          aria-hidden
                        />
                      )}
                    <span className="truncate">{m.task.title}</span>
                  </span>
                ) : (
                  <MonthBlockChip
                    key={`b-${m.block.id}-${m.block.occurrenceStart.toISOString()}`}
                    task={tasksById.get(m.block.task_id)}
                  />
                ),
              )}
              {markers.length > VISIBLE_MARKERS && (
                <span className="text-muted-foreground px-1 text-[9px]">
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

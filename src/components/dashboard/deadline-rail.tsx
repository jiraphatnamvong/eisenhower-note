"use client";

import { format } from "date-fns";
import { CalendarClockIcon, InboxIcon, TriangleAlertIcon } from "lucide-react";

import { Board, BoardEmpty } from "@/components/board/board";
import { OutlinedPlate, Plate, QuadrantPlate } from "@/components/board/plate";
import { ListRowsSkeleton } from "@/components/board/skeleton";
import type { Task } from "@/lib/data";
import { deadlineDate } from "@/lib/calendar";
import { daysUntilDeadline } from "@/lib/format";
import { quadrantById, TITLE_WEIGHT } from "@/lib/quadrants";
import { useUIStore } from "@/lib/store/ui";
import { cn } from "@/lib/utils";

export function DeadlineRail({
  overdue,
  days,
  loading = false,
}: {
  loading?: boolean;
  overdue: Task[];
  days: {
    day: Date;
    dayStr: string;
    label: string;
    isToday: boolean;
    due: Task[];
  }[];
}) {
  const count = overdue.length + days.reduce((n, d) => n + d.due.length, 0);
  const stops = [
    ...(overdue.length > 0
      ? [
          {
            key: "overdue",
            label: "Overdue",
            tone: "overdue" as const,
            due: overdue,
            day: null,
          },
        ]
      : []),
    ...days.map((d) => ({
      key: d.dayStr,
      label: d.label,
      tone: d.isToday ? ("today" as const) : ("day" as const),
      due: d.due,
      day: d.day,
    })),
  ];

  return (
    <Board
      label="Due & overdue"
      title="Due & overdue"
      titleAs="h2"
      hint="what slipped, what's coming"
      plate={
        <OutlinedPlate>
          <CalendarClockIcon className="size-4" />
        </OutlinedPlate>
      }
      count={loading ? null : count}
    >
      {loading ? (
        <ListRowsSkeleton rows={3} />
      ) : stops.length === 0 ? (
        <BoardEmpty>Nothing due this week.</BoardEmpty>
      ) : (
        <ol className="py-1">
          {stops.map((stop, i) => (
            <li
              key={stop.key}
              className="relative grid grid-cols-[3.5rem_minmax(0,1fr)]"
            >
              {/* Rail segment: red through what slipped, ink after. */}
              <span
                aria-hidden
                className={cn(
                  "absolute left-7 w-0.5 -translate-x-1/2",
                  stop.tone === "overdue" ? "bg-q1" : "bg-foreground/50",
                  i === 0 ? "top-5" : "top-0",
                  i === stops.length - 1 ? "h-5" : "bottom-0",
                )}
              />
              <div className="relative flex justify-center pt-2">
                <RailStop tone={stop.tone} day={stop.day} />
              </div>
              <div className="min-w-0 pt-2.5 pr-3 pb-3">
                <div className="flex items-baseline gap-2">
                  <h3
                    className={cn(
                      "caps text-[15px] font-bold",
                      stop.tone === "overdue" && "text-q1",
                    )}
                  >
                    {stop.label}
                  </h3>
                  <span className="font-condensed text-muted-foreground text-sm font-semibold tabular-nums">
                    {stop.due.length}
                  </span>
                </div>
                <ul className="mt-1 divide-y">
                  {stop.due.map((task) => (
                    <DueRow
                      key={task.id}
                      task={task}
                      overdue={stop.tone === "overdue"}
                    />
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Board>
  );
}

function RailStop({
  tone,
  day,
}: {
  tone: "overdue" | "today" | "day";
  day: Date | null;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "font-condensed relative z-10 grid size-7 place-items-center rounded-[3px] text-[15px] leading-none font-bold tabular-nums",
        tone === "overdue" && "bg-q1 text-white",
        tone === "today" && "bg-band text-band-foreground",
        tone === "day" && "bg-card text-foreground ring-foreground/50 ring-1",
      )}
    >
      {tone === "overdue" ? (
        <TriangleAlertIcon className="size-4" />
      ) : (
        day && format(day, "d")
      )}
    </span>
  );
}

function DueRow({ task, overdue }: { task: Task; overdue: boolean }) {
  const openTask = useUIStore((s) => s.openTask);
  const q = quadrantById(task.quadrant);
  const late = overdue && task.deadline ? -daysUntilDeadline(task.deadline) : 0;

  return (
    <li>
      <button
        type="button"
        onClick={() => openTask(task.id)}
        className={cn(
          "focus-visible:ring-ring -mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-2.5 rounded-[3px] px-2 py-2 text-left transition-colors outline-none focus-visible:ring-2",
          overdue
            ? "border-q1/40 bg-q1/10 hover:bg-q1/15 my-1 border"
            : "hover:bg-muted/70",
        )}
      >
        {q ? (
          <QuadrantPlate quadrant={q.id} size="md" />
        ) : (
          <Plate className="text-muted-foreground ring-foreground/30 size-5 ring-1 ring-inset">
            <InboxIcon className="size-3" />
          </Plate>
        )}
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-[15px] leading-snug",
              TITLE_WEIGHT[task.quadrant],
            )}
          >
            {task.title}
          </span>
          {overdue && (
            <span className="font-condensed text-due-ink block text-[13px] font-semibold tabular-nums">
              Due{" "}
              {task.deadline && format(deadlineDate(task.deadline), "MMM d")} ·{" "}
              {late}d late
            </span>
          )}
        </span>
        <span className="font-condensed text-muted-foreground w-14 shrink-0 text-[12px] font-semibold sm:w-16 sm:text-[13px]">
          {q ? q.label : "Inbox"}
        </span>
      </button>
    </li>
  );
}

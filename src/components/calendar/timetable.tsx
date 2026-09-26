"use client";

import { format, isToday } from "date-fns";
import { CheckIcon, RepeatIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useNowMinute } from "@/lib/hooks/use-now-minute";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Task } from "@/lib/data";
import {
  blockDisplayState,
  blockGeometry,
  blocksOn,
  blockTimeRange,
  type ExpandedBlock,
  GRID_HOURS,
  HOUR_START,
  isDueOn,
  isOverdue,
  layoutLanes,
  PX_PER_HOUR,
  hourLabel,
} from "@/lib/calendar";
import { useUnlinkBlock } from "@/lib/hooks/use-blocks";
import { quadrantById } from "@/lib/quadrants";
import { completionKey } from "@/lib/routines";
import { useUIStore } from "@/lib/store/ui";
import { cn } from "@/lib/utils";
import { NowRule } from "@/components/board/now-rule";
import { TimeCellFace } from "@/components/task/time-cell";
import { QuadrantPlate } from "@/components/board/plate";

interface TimetableProps {
  /** The day shown (the calendar's anchor). */
  day: Date;
  blocks: ExpandedBlock[];
  /** Tasks with deadlines, for the Due row (FR-C3). */
  deadlineTasks: Task[];
  tasksById: Map<string, Task>;
  /** `${taskId}:${yyyy-MM-dd}` keys for routine check-offs (D12). */
  completions: Set<string>;
}

/** One day on a 24h axis: the Due row, then the hour grid with the day's
 *  blocks in side-by-side lanes (D10) and the NOW line when it's today. */
export function Timetable({
  day,
  blocks,
  deadlineTasks,
  tasksById,
  completions,
}: TimetableProps) {
  const deadlines = deadlineTasks.filter((t) => isDueOn(t, day));
  const scrollRef = useRef<HTMLDivElement>(null);
  const dayKey = format(day, "yyyy-MM-dd");

  // The axis is 24h: land on the current hour (today) or on working hours
  // (7:00) otherwise, so content is never below the fold. If the grid isn't
  // laid out yet (clientHeight 0), wait for it before scrolling.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const apply = () => {
      const hour = isToday(day) ? new Date().getHours() : 7;
      // Leave room above the first hour label (it sits half above its line).
      el.scrollTop = Math.max(0, (hour - 1) * PX_PER_HOUR - 12);
    };
    if (el.clientHeight > 0) {
      apply();
      return;
    }
    const observer = new ResizeObserver(() => {
      if (el.clientHeight > 0) {
        apply();
        observer.disconnect();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dayKey tracks day
  }, [dayKey]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Due row: the day's deadlines as readable plates (FR-C3). */}
      {deadlines.length > 0 && (
        <div className="bg-card grid shrink-0 grid-cols-[3.5rem_minmax(0,1fr)] border-b">
          <div className="font-condensed text-muted-foreground pt-2.5 pr-2 text-right text-[11px] font-semibold tracking-[0.04em] uppercase">
            Due
          </div>
          <div className="flex flex-wrap gap-1.5 border-l px-2 py-2">
            {deadlines.map((t) => (
              <DeadlineMarker key={t.id} task={t} />
            ))}
          </div>
        </div>
      )}

      {/* Time grid */}
      <div
        ref={scrollRef}
        className="relative min-h-0 flex-1 overflow-y-auto"
        role="region"
        aria-label="Time grid"
        tabIndex={0}
      >
        {blocks.length === 0 && (
          <div className="pointer-events-none sticky top-1/3 z-10 -mb-20 flex h-20 flex-col items-center justify-center gap-2 text-center">
            <span aria-hidden>
              <TimeCellFace scheduled={null} className="bg-card" />
            </span>
            <p className="text-muted-foreground max-w-64 text-sm text-balance">
              Nothing timeboxed here. Give a task a time from its{" "}
              <span className="font-condensed font-semibold">--:--</span> cell
              on the Matrix.
            </p>
          </div>
        )}
        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)]">
          <div>
            {GRID_HOURS.map((hour) => (
              <div
                key={hour}
                className="font-condensed text-muted-foreground h-14 -translate-y-[0.4em] pr-2 text-right text-xs leading-none font-semibold tabular-nums first:translate-y-0"
              >
                {hourLabel(hour)}
              </div>
            ))}
          </div>
          <DayColumn
            day={day}
            blocks={blocksOn(blocks, day)}
            tasksById={tasksById}
            completions={completions}
          />
        </div>
      </div>
    </div>
  );
}

function DayColumn({
  day,
  blocks,
  tasksById,
  completions,
}: {
  day: Date;
  blocks: ExpandedBlock[];
  tasksById: Map<string, Task>;
  completions: Set<string>;
}) {
  // D10: side-by-side lanes for overlapping blocks.
  const laidOut = layoutLanes(blocks);

  return (
    <div className="bg-card relative border-l">
      {GRID_HOURS.map((hour) => (
        <SlotCell key={hour} day={day} hour={hour} />
      ))}
      {laidOut.map(({ block, lane, lanes }) => (
        <TimetableBlock
          key={`${block.id}-${block.occurrenceStart.toISOString()}`}
          block={block}
          task={tasksById.get(block.task_id)}
          completed={completions.has(
            completionKey(block.task_id, block.occurrenceStart),
          )}
          lane={lane}
          lanes={lanes}
        />
      ))}
      {isToday(day) && <NowLine />}
    </div>
  );
}

/** Ink rule across today's column at the current minute, with its time. */
function NowLine() {
  const now = useNowMinute();
  if (!now) return null;
  const top =
    ((now.getHours() - HOUR_START) * 60 + now.getMinutes()) *
    (PX_PER_HOUR / 60);
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
      style={{ top: top - 9 }}
    >
      <NowRule now={now} />
    </div>
  );
}

/** One hour cell (read-only grid line; scheduling happens via the picker). */
function SlotCell({ day, hour }: { day: Date; hour: number }) {
  return (
    <div
      data-slot-time={`${format(day, "yyyy-MM-dd")} ${hour}:00`}
      className="border-border h-14 border-b"
    />
  );
}

function DeadlineMarker({ task }: { task: Task }) {
  const overdue = isOverdue(task);

  return (
    <div
      className={cn(
        "flex max-w-full min-w-0 items-center gap-1.5 rounded-[3px] border px-2 py-1 text-[13px]",
        overdue
          ? "border-q1/40 bg-q1/10 text-due-ink"
          : "bg-card text-foreground",
      )}
      title={task.title}
    >
      {overdue && (
        <TriangleAlertIcon className="size-3.5 shrink-0" aria-hidden />
      )}
      <span className="truncate">
        <span className="font-condensed text-[11px] font-semibold tracking-[0.04em] uppercase opacity-75">
          deadline:
        </span>{" "}
        <span className="font-medium">{task.title}</span>
      </span>
    </div>
  );
}

function TimetableBlock({
  block,
  task,
  completed,
  lane,
  lanes,
}: {
  block: ExpandedBlock;
  task: Task | undefined;
  completed: boolean;
  lane: number;
  lanes: number;
}) {
  const unlinkBlock = useUnlinkBlock();
  const openTask = useUIStore((s) => s.openTask);
  const [confirmUnlink, setConfirmUnlink] = useState(false);

  const start = block.occurrenceStart;
  const end = block.occurrenceEnd;
  const { top, height } = blockGeometry(start, end);

  // D11: display state derives from the linked task / completion log.
  const display = blockDisplayState(task, completed);
  const quadrantStyle = task ? quadrantById(task.quadrant) : undefined;
  const fill =
    display === "archived"
      ? cn("border border-dashed bg-transparent", quadrantStyle?.hollow)
      : display === "done"
        ? "bg-muted text-muted-foreground border"
        : (quadrantStyle?.tint ??
          "border-foreground/25 bg-secondary text-foreground");

  // Blocks are read-rendered: times change via the schedule fields on the
  // task; unlink (✕) is the only removal path (D11/D12).
  return (
    <div
      style={{
        top,
        height,
        left: `calc(${(lane / lanes) * 100}% + 1px)`,
        width: `calc(${100 / lanes}% - 2px)`,
      }}
      className={cn(
        "group absolute z-10 flex flex-col overflow-hidden rounded-[3px] border px-2 py-1 text-[13px] font-semibold",
        fill,
      )}
    >
      <button
        type="button"
        className="flex min-h-0 flex-1 flex-col items-stretch justify-start overflow-hidden text-left"
        aria-label={`Scheduled block: ${task?.title ?? "task"}`}
        title={
          task ? `${task.title} · ${blockTimeRange(start, end)}` : undefined
        }
        onClick={() => task && openTask(task.id)}
      >
        <span className="flex min-w-0 items-start gap-1.5 pointer-coarse:pr-8">
          {task && task.quadrant !== 0 && display !== "done" && (
            <QuadrantPlate quadrant={task.quadrant} size="sm" />
          )}
          {/* The start plate needs room: on phones it drops out of shared
              lanes (the range line below always carries the time). */}
          {display === "active" && (
            <span
              className={cn(
                lanes > 1 && "max-sm:hidden",
                "bg-signal text-signal-foreground font-condensed shrink-0 rounded-[2px] px-1 text-[12px] leading-[18px] font-bold tabular-nums",
              )}
            >
              {format(start, "HH:mm")}
            </span>
          )}
          <span className={cn(height >= 56 ? "line-clamp-2" : "truncate")}>
            {display === "done" && (
              <CheckIcon className="mr-1 inline size-3.5 align-[-2px]" />
            )}
            {block.recurring && (
              <RepeatIcon className="mr-1 inline size-3.5 align-[-2px]" />
            )}
            {task?.title ?? "Task"}
          </span>
        </span>
        {/* Short blocks have no room for a second line. */}
        {height >= 44 && (
          <span className="font-condensed block text-xs font-semibold tabular-nums opacity-85">
            {blockTimeRange(start, end)}
          </span>
        )}
      </button>

      {/* Unlink ✕ — the only way blocks are ever removed (D11). */}
      <button
        type="button"
        aria-label={`Unlink "${task?.title ?? "task"}"`}
        title={
          block.recurring
            ? "Remove the whole series (keeps the task)"
            : "Unlink (keeps the task)"
        }
        onClick={() =>
          block.recurring
            ? setConfirmUnlink(true)
            : unlinkBlock.mutate(block.id)
        }
        // 44px hit area around a 24px plate; always shown on touch screens,
        // which have no hover to reveal it.
        className="group/unlink absolute top-0 right-0 grid size-11 place-items-start justify-items-end p-1 opacity-0 transition-opacity outline-none group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
      >
        <span className="bg-card text-foreground group-focus-visible/unlink:ring-ring grid size-6 place-items-center rounded-[2px] border group-focus-visible/unlink:ring-2">
          <XIcon className="size-3" />
        </span>
      </button>

      <ConfirmDialog
        open={confirmUnlink}
        onOpenChange={setConfirmUnlink}
        title="Remove this recurring series?"
        description="This removes the whole series from the calendar. The task and its completion history stay."
        confirmLabel="Remove series"
        onConfirm={() => unlinkBlock.mutate(block.id)}
      />
    </div>
  );
}

"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { format, isSameDay, isToday, isBefore, startOfDay } from "date-fns";
import { CheckIcon, RepeatIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { Task } from "@/lib/data";
import {
  GRID_HOURS,
  PX_PER_HOUR,
  blockDisplayState,
  blockGeometry,
  blockTimeRange,
  layoutLanes,
  resizedEnd,
  type ExpandedBlock,
} from "@/lib/calendar";
import { useUnlinkBlock } from "@/lib/hooks/use-blocks";
import { quadrantById } from "@/lib/quadrants";
import { completionKey } from "@/lib/routines";
import { useUIStore } from "@/lib/store/ui";
import { cn } from "@/lib/utils";

interface WeekGridProps {
  days: Date[];
  blocks: ExpandedBlock[];
  /** Tasks with deadlines, for the all-day marker strip (FR-C3). */
  deadlineTasks: Task[];
  tasksById: Map<string, Task>;
  /** `${taskId}:${yyyy-MM-dd}` keys for routine check-offs (D12). */
  completions: Set<string>;
  onResizeBlock: (id: string, start: Date, end: Date) => void;
}

export function WeekGrid({
  days,
  blocks,
  deadlineTasks,
  tasksById,
  completions,
  onResizeBlock,
}: WeekGridProps) {
  const columns = `3rem repeat(${days.length}, minmax(0, 1fr))`;
  const scrollRef = useRef<HTMLDivElement>(null);
  const daysKey = days.map((d) => format(d, "yyyy-MM-dd")).join(",");

  // The axis is 24h: land on the current hour (today in view) or on working
  // hours (7:00) otherwise, so content is never below the fold. On phones the
  // pane starts display:none, where scrollTop is a no-op — wait for the grid
  // to become visible before applying.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const apply = () => {
      const now = new Date();
      const hour = days.some((d) => isToday(d)) ? now.getHours() : 7;
      el.scrollTop = Math.max(0, hour - 1) * PX_PER_HOUR;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- daysKey tracks days
  }, [daysKey]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Day headers */}
      <div
        className="grid shrink-0 border-b"
        style={{ gridTemplateColumns: columns }}
      >
        <div />
        {days.map((day) => (
          <div
            key={day.toISOString()}
            className={cn(
              "border-l py-2 text-center text-xs font-medium",
              isToday(day)
                ? "bg-indigo-50/50 font-semibold text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300"
                : "text-muted-foreground",
            )}
          >
            {format(day, days.length === 1 ? "EEEE, MMM d" : "EEE d")}
          </div>
        ))}
      </div>

      {/* Deadline strip (all-day markers) */}
      <div
        className="grid shrink-0 border-b"
        style={{ gridTemplateColumns: columns }}
      >
        <div className="text-muted-foreground pr-2 text-right text-[10px] leading-6">
          all-day
        </div>
        {days.map((day) => (
          <div
            key={day.toISOString()}
            className="min-h-6 space-y-0.5 border-l px-1 py-0.5"
          >
            {deadlineTasks
              .filter(
                (t) =>
                  t.deadline &&
                  isSameDay(new Date(`${t.deadline}T00:00:00`), day),
              )
              .map((t) => (
                <DeadlineMarker key={t.id} task={t} />
              ))}
          </div>
        ))}
      </div>

      {/* Time grid */}
      <div
        ref={scrollRef}
        className="relative min-h-0 flex-1 overflow-y-auto"
        role="region"
        aria-label="Time grid"
        tabIndex={0}
      >
        {blocks.length === 0 && deadlineTasks.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 z-10 flex flex-col items-center gap-2 text-center">
            <span className="bg-primary/10 text-primary grid size-10 place-items-center rounded-xl">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="size-5"
                aria-hidden
              >
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
            </span>
            <p className="text-muted-foreground max-w-56 text-xs text-balance">
              Nothing scheduled — drag a task from the matrix to timebox it.
            </p>
          </div>
        )}
        <div className="grid" style={{ gridTemplateColumns: columns }}>
          <div>
            {GRID_HOURS.map((hour) => (
              <div
                key={hour}
                className="text-muted-foreground h-14 pr-2 text-right text-[11px] leading-none tabular-nums"
              >
                {hour}:00
              </div>
            ))}
          </div>
          {days.map((day) => (
            <DayColumn
              key={day.toISOString()}
              day={day}
              blocks={blocks.filter((b) => isSameDay(b.occurrenceStart, day))}
              tasksById={tasksById}
              completions={completions}
              onResizeBlock={onResizeBlock}
            />
          ))}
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
  onResizeBlock,
}: {
  day: Date;
  blocks: ExpandedBlock[];
  tasksById: Map<string, Task>;
  completions: Set<string>;
  onResizeBlock: WeekGridProps["onResizeBlock"];
}) {
  // D10: side-by-side lanes for overlapping blocks.
  const laidOut = layoutLanes(blocks);

  return (
    <div
      className={cn(
        "relative border-l",
        isToday(day) && "bg-indigo-50/40 dark:bg-indigo-950/20",
      )}
    >
      {GRID_HOURS.map((hour) => (
        <SlotCell key={hour} day={day} hour={hour} />
      ))}
      {laidOut.map(({ block, lane, lanes }) => (
        <WeekBlock
          key={`${block.id}-${block.occurrenceStart.toISOString()}`}
          block={block}
          task={tasksById.get(block.task_id)}
          completed={completions.has(
            completionKey(block.task_id, block.occurrenceStart),
          )}
          lane={lane}
          lanes={lanes}
          onResize={onResizeBlock}
        />
      ))}
    </div>
  );
}

/** One hour cell; droppable timebox target (FR-C2). */
function SlotCell({ day, hour }: { day: Date; hour: number }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${format(day, "yyyy-MM-dd")}-${hour}`,
    data: { type: "slot", day: format(day, "yyyy-MM-dd"), hour },
  });

  return (
    <div
      ref={setNodeRef}
      data-slot-time={`${format(day, "yyyy-MM-dd")} ${hour}:00`}
      className={cn(
        "border-border/70 dark:border-border h-14 border-b transition-colors",
        isOver && "bg-primary/15 ring-primary/50 ring-2 ring-inset",
      )}
    />
  );
}

function DeadlineMarker({ task }: { task: Task }) {
  const overdue =
    task.deadline !== null &&
    isBefore(new Date(`${task.deadline}T00:00:00`), startOfDay(new Date())) &&
    (task.status === "open" || task.status === "in_progress");

  return (
    <div
      className={cn(
        "flex items-center gap-1 truncate rounded px-1.5 py-0.5 text-[10px] font-medium",
        overdue
          ? "border border-red-300 bg-red-100 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-300"
          : "bg-muted text-muted-foreground border",
      )}
      title={task.title}
    >
      {overdue && (
        <TriangleAlertIcon className="size-2.5 shrink-0" aria-hidden />
      )}
      <span className="truncate">deadline: {task.title}</span>
    </div>
  );
}

function WeekBlock({
  block,
  task,
  completed,
  lane,
  lanes,
  onResize,
}: {
  block: ExpandedBlock;
  task: Task | undefined;
  completed: boolean;
  lane: number;
  lanes: number;
  onResize: WeekGridProps["onResizeBlock"];
}) {
  const unlinkBlock = useUnlinkBlock();
  const openTask = useUIStore((s) => s.openTask);
  const [previewEnd, setPreviewEnd] = useState<Date | null>(null);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const resizeState = useRef<{ startY: number; startEnd: Date } | null>(null);

  // Moving/resizing a recurring series via an occurrence is ambiguous — only
  // one-off blocks drag/resize; unlink works on both (series-wide, D12).
  const interactive = !block.recurring;
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `block-${block.id}-${block.occurrenceStart.toISOString()}`,
      data: { block },
      disabled: !interactive,
    });

  const start = block.occurrenceStart;
  const end = previewEnd ?? block.occurrenceEnd;
  const { top, height } = blockGeometry(start, end);

  // D11: display state derives from the linked task / completion log.
  const display = blockDisplayState(task, completed);
  const quadrantStyle = task ? quadrantById(task.quadrant) : undefined;
  const fill =
    display === "archived"
      ? cn("border border-dashed bg-transparent", quadrantStyle?.hollow)
      : cn(
          quadrantStyle?.fill ??
            "border-primary bg-primary/90 text-primary-foreground",
          display === "done" && "opacity-60 saturate-50",
        );

  function onResizePointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    resizeState.current = { startY: e.clientY, startEnd: end };

    const onMove = (ev: PointerEvent) => {
      const state = resizeState.current;
      if (!state) return;
      setPreviewEnd(
        resizedEnd(start, state.startEnd, ev.clientY - state.startY),
      );
    };
    const onUp = (ev: PointerEvent) => {
      const state = resizeState.current;
      resizeState.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (!state) return;
      const nextEnd = resizedEnd(
        start,
        state.startEnd,
        ev.clientY - state.startY,
      );
      setPreviewEnd(null);
      if (nextEnd.getTime() !== state.startEnd.getTime()) {
        onResize(block.id, start, nextEnd);
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        top,
        height,
        left: `calc(${(lane / lanes) * 100}% + 1px)`,
        width: `calc(${100 / lanes}% - 2px)`,
        transform: CSS.Translate.toString(transform),
      }}
      className={cn(
        "group absolute z-10 flex flex-col overflow-hidden rounded-md border px-1.5 py-0.5 text-xs font-medium shadow-sm",
        fill,
        isDragging && "opacity-40",
      )}
    >
      <button
        type="button"
        className={cn(
          "min-h-0 flex-1 overflow-hidden text-left",
          interactive && "cursor-grab touch-none active:cursor-grabbing",
        )}
        aria-label={`Scheduled block: ${task?.title ?? "task"}`}
        title={
          task ? `${task.title} · ${blockTimeRange(start, end)}` : undefined
        }
        onClick={() => task && openTask(task.id)}
        {...listeners}
        {...attributes}
      >
        <span className="block truncate">
          {display === "done" && <CheckIcon className="mr-0.5 inline size-3" />}
          {block.recurring && <RepeatIcon className="mr-0.5 inline size-3" />}
          {task?.title ?? "Task"}
        </span>
        {/* Short blocks have no room for a second line. */}
        {height >= 44 && (
          <span className="block text-[10px] font-normal tabular-nums opacity-80">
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
        className="absolute top-0.5 right-0.5 grid size-5 place-items-center rounded bg-black/20 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      >
        <XIcon className="size-3" />
      </button>

      {interactive && (
        <button
          type="button"
          aria-label={`Resize "${task?.title ?? "task"}"`}
          onPointerDown={onResizePointerDown}
          className="absolute inset-x-0 bottom-0 h-2 cursor-ns-resize touch-none opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        >
          <span className="absolute inset-x-3 bottom-0.5 h-0.5 rounded bg-white/60" />
        </button>
      )}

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

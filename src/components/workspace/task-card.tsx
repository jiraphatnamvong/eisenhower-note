"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { addDays, format, startOfWeek } from "date-fns";
import { CheckIcon, GripVerticalIcon } from "lucide-react";
import { useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { scheduledLabel } from "@/lib/calendar";
import type { Task } from "@/lib/data";
import { formatDeadline, formatEst } from "@/lib/quadrants";
import { useBlocks } from "@/lib/hooks/use-blocks";
import {
  useCompleteOccurrence,
  useCompletions,
  useUncompleteOccurrence,
} from "@/lib/hooks/use-completions";
import { useFutureBlocksToast } from "@/lib/hooks/use-future-blocks-toast";
import { useUpdateTask } from "@/lib/hooks/use-tasks";
import { completionSet, isRoutine, routineDoneToday } from "@/lib/routines";
import { useUIStore } from "@/lib/store/ui";
import { cn } from "@/lib/utils";

// Slide (160ms) then collapse (160ms after a 140ms hold) — see globals.css.
const COMPLETE_ANIMATION_MS = 300;
/** Only rows created moments ago fade in; the rest render at rest. */
const FRESH_MS = 10_000;

/** The next slot label for a task, anchored to the real current week — not
 *  the week the calendar page happens to be viewing. */
function useScheduledLabel(taskId: string) {
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const { data: blocks } = useBlocks(weekStart);
  return scheduledLabel(taskId, blocks ?? [], weekStart);
}

/** One departure-board row: check · TIME · title/remarks · drag handle. */
export function TaskCard({ task }: { task: Task; index?: number }) {
  const openTask = useUIStore((s) => s.openTask);
  const openSchedulePicker = useUIStore((s) => s.openSchedulePicker);
  const updateTask = useUpdateTask();
  const notifyFutureBlocks = useFutureBlocksToast();
  const [completing, setCompleting] = useState(false);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { task } });

  const scheduled = useScheduledLabel(task.id);
  // Captured on mount: a new row fades in once, never on later re-renders.
  const [fresh] = useState(
    () => Date.now() - Date.parse(task.created_at) < FRESH_MS,
  );

  // D12: routine check-off state comes from the completion log, never status.
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const { data: completions } = useCompletions(
    weekStart,
    addDays(weekStart, 7),
  );
  const completeOccurrence = useCompleteOccurrence();
  const uncompleteOccurrence = useUncompleteOccurrence();
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const routine = isRoutine(task);
  const doneToday = routineDoneToday(
    task,
    completionSet(completions ?? []),
    new Date(),
  );

  function toggleDone(checked: boolean | "indeterminate") {
    if (routine) {
      const args = { taskId: task.id, date: todayStr };
      if (checked === true) completeOccurrence.mutate(args);
      else uncompleteOccurrence.mutate(args);
      return;
    }
    if (checked === true) {
      // The row departs (strike + slide) so completing feels deliberate,
      // then the optimistic mutation removes it from the board.
      setCompleting(true);
      window.setTimeout(() => {
        updateTask.mutate(
          { id: task.id, patch: { status: "done" } },
          {
            onError: () => setCompleting(false),
            // D11: blocks stay; surface future ones with an optional cleanup.
            onSuccess: () => void notifyFutureBlocks(task),
          },
        );
      }, COMPLETE_ANIMATION_MS);
    } else {
      updateTask.mutate({ id: task.id, patch: { status: "open" } });
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "bg-card grid grid-rows-[1fr]",
        fresh && "task-row-enter",
        isDragging && "opacity-35",
        completing && "task-row-depart",
      )}
    >
      <div className="relative flex min-h-0 items-stretch overflow-hidden">
        {/* The whole 44px cell is the hit area; the label forwards clicks. */}
        <label className="grid w-11 shrink-0 cursor-pointer place-items-center">
          <Checkbox
            aria-label={
              routine
                ? `Mark "${task.title}" done today`
                : `Mark "${task.title}" done`
            }
            checked={routine ? doneToday : completing || task.status === "done"}
            onCheckedChange={toggleDone}
            className="border-foreground/40 size-[18px] rounded-[3px]"
          />
        </label>
        <TimeCell
          title={task.title}
          scheduled={scheduled}
          onClick={() => openSchedulePicker(task.id)}
        />
        <button
          type="button"
          onClick={() => openTask(task.id)}
          className="hover:bg-muted/70 focus-visible:ring-ring min-h-12 min-w-0 flex-1 px-3 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
        >
          <TaskCardBody
            task={task}
            completing={completing}
            doneToday={doneToday}
          />
        </button>
        <button
          type="button"
          aria-label={`Drag "${task.title}"`}
          className="text-muted-foreground/70 hover:text-foreground focus-visible:ring-ring grid w-10 shrink-0 cursor-grab touch-none place-items-center outline-none focus-visible:ring-2 focus-visible:ring-inset active:cursor-grabbing"
          {...listeners}
          {...attributes}
        >
          <GripVerticalIcon className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** The lifted row inside the DragOverlay: same anatomy, one elevation step. */
export function TaskCardOverlay({ task }: { task: Task }) {
  const scheduled = useScheduledLabel(task.id);
  return (
    <div className="bg-card ring-foreground/15 flex cursor-grabbing items-stretch shadow-[0_14px_32px_-10px_oklch(0.2_0.04_262/0.45),0_2px_6px_oklch(0.2_0.04_262/0.12)] ring-1">
      <div className="grid w-11 shrink-0 place-items-center">
        <span className="border-foreground/40 size-[18px] rounded-[3px] border" />
      </div>
      <span className="flex w-[4.25rem] shrink-0 items-center">
        <TimeCellFace scheduled={scheduled} />
      </span>
      <div className="min-h-12 min-w-0 flex-1 px-3 py-2">
        <TaskCardBody task={task} />
      </div>
      <div className="text-foreground grid w-10 shrink-0 place-items-center">
        <GripVerticalIcon className="size-4" />
      </div>
    </div>
  );
}

/** The signature control: a yellow slot plate once the task has a time,
 *  an empty --:-- until then. Either way, it opens the schedule picker. */
function TimeCell({
  title,
  scheduled,
  onClick,
}: {
  title: string;
  scheduled: string | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Schedule "${title}"`}
      title={scheduled ? `Scheduled ${scheduled}` : "Give it a time"}
      onClick={onClick}
      className="group/time focus-visible:ring-ring flex w-[4.25rem] shrink-0 items-center outline-none focus-visible:ring-2 focus-visible:ring-inset"
    >
      <TimeCellFace scheduled={scheduled} />
    </button>
  );
}

function TimeCellFace({ scheduled }: { scheduled: string | null }) {
  if (!scheduled) {
    return (
      <span className="border-input text-muted-foreground group-hover/time:border-foreground/50 group-hover/time:text-foreground font-condensed flex h-9 w-[4.25rem] items-center justify-center rounded-[3px] border border-dashed text-[15px] font-semibold tabular-nums transition-colors">
        --:--
      </span>
    );
  }
  // "Tue 9:00" → day plate over a zero-padded 24h time.
  const [day, time] = scheduled.split(" ");
  return (
    <span className="bg-signal text-signal-foreground flex h-9 w-[4.25rem] flex-col items-center justify-center rounded-[3px] leading-none group-hover/time:brightness-105">
      <span className="font-condensed text-[10px] font-bold tracking-[0.04em] uppercase">
        {day}
      </span>
      {/* Keeps the text "Tue 09:00" for search and assistive tech. */}{" "}
      <span className="font-condensed mt-0.5 text-[16px] font-bold tabular-nums">
        {time.padStart(5, "0")}
      </span>
    </span>
  );
}

// Ink weight carries importance: Do reads heaviest, Delete lightest.
export const TITLE_WEIGHT: Record<number, string> = {
  0: "font-medium",
  1: "font-semibold",
  2: "font-medium",
  3: "font-medium",
  4: "font-normal text-muted-foreground",
};

/** Row content — title line plus a remarks line (status, due, estimate). */
export function TaskCardBody({
  task,
  completing = false,
  doneToday = false,
}: {
  task: Task;
  completing?: boolean;
  doneToday?: boolean;
}) {
  const deadline = task.deadline ? formatDeadline(task.deadline) : null;
  const est = formatEst(task.est_minutes);
  const routine = task.type === "routine";
  const cadence = routine
    ? task.repeats === "weekly"
      ? "Every week"
      : "Every day"
    : null;
  const inProgress = task.status === "in_progress";
  const hasRemarks = inProgress || deadline || est || cadence;

  return (
    <>
      <span
        className={cn(
          "block text-[15px] leading-snug text-pretty",
          routine ? "font-medium" : TITLE_WEIGHT[task.quadrant],
          doneToday && "text-muted-foreground",
          completing && "line-through decoration-2",
        )}
      >
        {task.title}
        {doneToday && (
          <span className="bg-foreground/10 text-foreground ml-2 inline-flex items-center gap-0.5 rounded-[2px] px-1.5 py-px align-[1px] text-[11px] font-semibold whitespace-nowrap">
            <CheckIcon className="size-3" aria-hidden />
            today
          </span>
        )}
      </span>
      {hasRemarks && (
        <span className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
          {inProgress && (
            <span className="text-foreground inline-flex items-center gap-1.5 font-semibold">
              <span
                className="bg-foreground size-2 rounded-[1px]"
                aria-hidden
              />
              In progress
            </span>
          )}
          {deadline && (
            <span className={cn(deadline.urgent && "text-q1 font-semibold")}>
              {deadlineRemark(deadline.label)}
            </span>
          )}
          {est && <span className="tabular-nums">{est}</span>}
          {cadence && <span>{cadence}</span>}
        </span>
      )}
    </>
  );
}

function deadlineRemark(label: string) {
  return label === "overdue" ? "Overdue" : `Due ${label}`;
}

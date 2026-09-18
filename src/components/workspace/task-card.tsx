"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { addDays, format, startOfWeek } from "date-fns";
import {
  CalendarIcon,
  CalendarClockIcon,
  CheckIcon,
  GripVerticalIcon,
  RepeatIcon,
} from "lucide-react";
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

const COMPLETE_ANIMATION_MS = 220;

export function TaskCard({ task, index = 0 }: { task: Task; index?: number }) {
  const openTask = useUIStore((s) => s.openTask);
  const openSchedulePicker = useUIStore((s) => s.openSchedulePicker);
  const updateTask = useUpdateTask();
  const notifyFutureBlocks = useFutureBlocksToast();
  const [completing, setCompleting] = useState(false);
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useSortable({ id: task.id, data: { task } });

  // Badge + check-off anchor to the real current week — not the week the
  // calendar pane happens to be viewing, so paging the calendar never
  // rewrites the card.
  const weekStart = startOfWeek(new Date(), {
    weekStartsOn: 1,
  });
  const { data: blocks } = useBlocks(weekStart);
  const scheduled = scheduledLabel(task.id, blocks ?? [], weekStart);

  // D12: routine check-off state comes from the completion log, never status.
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
      // Brief strikethrough/fade so completing feels deliberate, then the
      // (optimistic) mutation removes the card from the matrix.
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
      style={{
        transform: CSS.Translate.toString(transform),
        animationDelay: `${Math.min(index, 8) * 30}ms`,
      }}
      className={cn(
        "task-card-enter bg-card flex items-stretch rounded-md border shadow-sm transition-all duration-150 hover:-translate-y-px hover:shadow-md",
        task.quadrant === 4 && "text-muted-foreground",
        isDragging && "opacity-40",
        completing && "scale-[0.98] opacity-50",
        doneToday && "opacity-60",
      )}
    >
      <div className="grid place-items-center pl-2.5">
        <Checkbox
          aria-label={
            routine
              ? `Mark "${task.title}" done today`
              : `Mark "${task.title}" done`
          }
          checked={routine ? doneToday : completing || task.status === "done"}
          onCheckedChange={toggleDone}
          className="size-5"
        />
      </div>
      <button
        type="button"
        onClick={() => openTask(task.id)}
        className="hover:bg-muted/60 min-h-11 flex-1 rounded-md px-2.5 py-2 text-left text-sm transition-colors"
      >
        <TaskCardBody
          task={task}
          completing={completing}
          scheduled={scheduled}
          doneToday={doneToday}
        />
      </button>
      <button
        type="button"
        aria-label={`Schedule "${task.title}"`}
        onClick={() => openSchedulePicker(task.id)}
        className="text-muted-foreground hover:text-foreground grid min-h-11 min-w-11 place-items-center lg:hidden"
      >
        <CalendarClockIcon className="size-4" />
      </button>
      <button
        type="button"
        aria-label={`Drag "${task.title}"`}
        className="text-muted-foreground/70 hover:text-foreground grid min-w-11 cursor-grab touch-none place-items-center active:cursor-grabbing"
        {...listeners}
        {...attributes}
      >
        <GripVerticalIcon className="size-4" />
      </button>
    </div>
  );
}

/** Shared card content — also rendered inside the DragOverlay. */
export function TaskCardBody({
  task,
  completing = false,
  scheduled = null,
  doneToday = false,
}: {
  task: Task;
  completing?: boolean;
  scheduled?: string | null;
  doneToday?: boolean;
}) {
  const deadline = task.deadline ? formatDeadline(task.deadline) : null;
  const est = formatEst(task.est_minutes);

  return (
    <>
      <span className={cn("block font-medium", completing && "line-through")}>
        {task.status === "in_progress" && (
          <span className="mr-1.5 inline-block size-1.5 animate-pulse rounded-full bg-amber-500 align-middle" />
        )}
        {task.type === "routine" && (
          <RepeatIcon
            className="text-muted-foreground mr-1 inline size-3 align-baseline"
            aria-hidden
          />
        )}
        {task.title}
        {doneToday && (
          <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckIcon className="size-2.5" aria-hidden />
            today
          </span>
        )}
        {scheduled && (
          <span className="bg-primary/10 text-primary ml-1.5 inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap">
            <CalendarIcon className="size-2.5" aria-hidden />
            {scheduled}
          </span>
        )}
      </span>
      {(deadline || est) && (
        <span
          className={cn(
            "mt-0.5 block text-xs",
            deadline?.urgent
              ? "text-red-600 dark:text-red-400"
              : "text-muted-foreground",
          )}
        >
          {deadline && `deadline ${deadline.label}`}
          {deadline && est && " · "}
          {est}
        </span>
      )}
    </>
  );
}

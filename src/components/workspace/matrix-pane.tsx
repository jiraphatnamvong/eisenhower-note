"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { InboxIcon, RepeatIcon, SparklesIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { Task } from "@/lib/data";
import { useTasks } from "@/lib/hooks/use-tasks";
import { useTasksRealtime } from "@/lib/hooks/use-tasks-realtime";
import { isRoutine } from "@/lib/routines";
import { cn } from "@/lib/utils";

import { QuickAdd } from "./quick-add";
import { QuadrantSection } from "./quadrant-section";
import { TaskCard } from "./task-card";

// The DndContext lives in Workspace so cards can drop between quadrants and
// reorder within them.
export function MatrixPane() {
  const tasksQuery = useTasks();
  useTasksRealtime();

  const tasks = tasksQuery.data ?? [];
  // Sort by position so optimistic reorder patches show immediately (the
  // cached array order only refreshes on the next fetch).
  const active = tasks
    .filter((t) => t.status === "open" || t.status === "in_progress")
    .sort((a, b) => a.position - b.position);
  // Routines are recurring commitments, not decisions — they live in their
  // own lane, out of the priority grid (2026-09: no 5th quadrant).
  const routines = active.filter(isRoutine);
  const oneOff = active.filter((t) => !isRoutine(t));
  const inbox = oneOff.filter((t) => t.quadrant === 0);

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col">
      <InboxSection tasks={inbox} />

      {/* Quadrants */}
      <div
        className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto p-3 pt-2 lg:grid-cols-2 lg:overflow-hidden"
        tabIndex={0}
      >
        {([1, 2, 3, 4] as const).map((id) => (
          <QuadrantSection key={id} quadrantId={id} tasks={oneOff} />
        ))}
      </div>

      {routines.length > 0 && <RoutinesSection tasks={routines} />}

      {tasksQuery.isError && (
        <div className="shrink-0 px-3 pb-3">
          <div className="border-destructive/30 bg-destructive/5 text-destructive flex items-center justify-between rounded-md border px-3 py-2 text-xs">
            <span>Couldn’t load tasks: {tasksQuery.error.message}</span>
            <button
              className="min-h-11 font-medium underline sm:min-h-0"
              onClick={() => tasksQuery.refetch()}
            >
              Retry
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function InboxSection({ tasks }: { tasks: Task[] }) {
  const { setNodeRef, isOver } = useDroppable({
    id: "quadrant-0",
    data: { quadrant: 0 },
  });

  return (
    <div className="shrink-0 p-3 pb-1">
      <div
        ref={setNodeRef}
        aria-label="Inbox"
        className={cn(
          "bg-card rounded-lg border shadow-sm transition-shadow",
          isOver && "ring-2 ring-zinc-400 dark:ring-zinc-500",
        )}
      >
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="text-muted-foreground flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase">
            <InboxIcon className="size-3.5" />
            Inbox
          </h2>
          <Badge variant="secondary" className="rounded-full">
            {tasks.length}
          </Badge>
        </div>
        <div className="space-y-2 px-3 pb-3">
          <QuickAdd />
          <SortableContext
            items={tasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            {tasks.length === 0 ? (
              <p className="text-muted-foreground flex items-center justify-center gap-1.5 py-2 text-center text-xs">
                <SparklesIcon className="size-3.5" />
                Inbox zero — dump a thought above, sort it later.
              </p>
            ) : (
              tasks.map((task, i) => (
                <TaskCard key={task.id} task={task} index={i} />
              ))
            )}
          </SortableContext>
        </div>
      </div>
    </div>
  );
}

/** Recurring commitments live here — sortable among themselves, but the lane
 *  is not a drop target and routines can't drop into quadrants (a routine's
 *  cadence, not a priority box, defines it). */
function RoutinesSection({ tasks }: { tasks: Task[] }) {
  return (
    <div className="shrink-0 p-3 pt-1">
      <div
        aria-label="Routines"
        className="bg-card rounded-lg border shadow-sm"
      >
        <div className="flex items-center justify-between px-3 py-2">
          <h2 className="text-muted-foreground flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase">
            <RepeatIcon className="size-3.5" />
            Routines
          </h2>
          <Badge variant="secondary" className="rounded-full">
            {tasks.length}
          </Badge>
        </div>
        <div className="space-y-2 px-3 pb-3">
          <SortableContext
            items={tasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            {tasks.map((task, i) => (
              <TaskCard key={task.id} task={task} index={i} />
            ))}
          </SortableContext>
        </div>
      </div>
    </div>
  );
}

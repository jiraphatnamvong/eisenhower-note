"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { InboxIcon, SparklesIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { Task } from "@/lib/data";
import { useTasks } from "@/lib/hooks/use-tasks";
import { useTasksRealtime } from "@/lib/hooks/use-tasks-realtime";
import { cn } from "@/lib/utils";

import { QuickAdd } from "./quick-add";
import { QuadrantSection } from "./quadrant-section";
import { TaskCard } from "./task-card";
import type { WorkspaceNotice } from "./workspace";

// The DndContext lives in Workspace so matrix cards can also drop onto
// calendar time slots (FR-C2).
export function MatrixPane({ notice }: { notice: WorkspaceNotice }) {
  const tasksQuery = useTasks();
  useTasksRealtime();

  const tasks = tasksQuery.data ?? [];
  // Sort by position so optimistic reorder patches show immediately (the
  // cached array order only refreshes on the next fetch).
  const active = tasks
    .filter((t) => t.status === "open" || t.status === "in_progress")
    .sort((a, b) => a.position - b.position);
  const inbox = active.filter((t) => t.quadrant === 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {notice && (
        <div
          role="alert"
          className="m-3 mb-0 shrink-0 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
        >
          {notice === "not-configured" ? (
            <>
              Supabase is not configured — set real credentials in{" "}
              <code>.env.local</code> (see <code>docs/SUPABASE_SETUP.md</code>).
              Task data won’t load until then.
            </>
          ) : (
            "Can’t reach Supabase right now. Your data is safe; retry below."
          )}
        </div>
      )}

      <InboxSection tasks={inbox} />

      {/* Quadrants */}
      <div
        className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-y-auto p-3 pt-2 lg:grid-cols-2 lg:overflow-hidden"
        tabIndex={0}
      >
        {([1, 2, 3, 4] as const).map((id) => (
          <QuadrantSection key={id} quadrantId={id} tasks={active} />
        ))}
      </div>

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

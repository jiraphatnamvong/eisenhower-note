"use client";

import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { TriangleAlertIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { QuadrantId, Task } from "@/lib/data";
import { overloadWarning, quadrantById } from "@/lib/quadrants";
import { cn } from "@/lib/utils";

import { TaskCard } from "./task-card";

export function QuadrantSection({
  quadrantId,
  tasks,
}: {
  quadrantId: Exclude<QuadrantId, 0>;
  tasks: Task[];
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `quadrant-${quadrantId}`,
    data: { quadrant: quadrantId },
  });

  const style = quadrantById(quadrantId);
  if (!style) return null;
  const quadrantTasks = tasks.filter((t) => t.quadrant === quadrantId);
  const warning = overloadWarning(quadrantId, quadrantTasks.length);

  return (
    <section
      ref={setNodeRef}
      aria-label={`Quadrant ${quadrantId}: ${style.label}`}
      className={cn(
        // Below lg the box grows with its content and the pane scrolls;
        // on desktop the grid is fixed-height and the list scrolls inside.
        "flex flex-col rounded-lg border transition-shadow lg:min-h-0",
        style.container,
        isOver && cn("ring-2", style.ring),
      )}
    >
      <div className="flex items-center gap-2 px-3 py-2">
        <span className={cn("size-2 rounded-full", style.dot)} />
        <h3
          className={cn(
            "text-xs font-bold tracking-wider uppercase",
            style.title,
          )}
        >
          {quadrantId} · {style.label}
        </h3>
        <span className={cn("hidden text-[10px] sm:inline", style.hintText)}>
          {style.hint}
        </span>
        <Badge
          variant="secondary"
          className={cn("ml-auto rounded-full border-0", style.count)}
        >
          {quadrantTasks.length}
        </Badge>
      </div>

      {warning && (
        <div
          role="status"
          className="mx-3 mb-2 flex items-center gap-1.5 rounded-md border border-red-200 bg-red-100/70 px-2.5 py-1.5 text-[11px] font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
        >
          <TriangleAlertIcon className="size-3.5 shrink-0" />
          {warning}
        </div>
      )}

      <div
        className="space-y-2 px-3 pb-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto"
        tabIndex={0}
      >
        <SortableContext
          items={quadrantTasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {quadrantTasks.length === 0 ? (
            <p className="flex min-h-12 items-center justify-center py-2 text-center text-xs text-balance text-zinc-600 dark:text-zinc-300">
              {style.emptyHint}
            </p>
          ) : (
            quadrantTasks.map((task, i) => (
              <TaskCard key={task.id} task={task} index={i} />
            ))
          )}
        </SortableContext>
      </div>
    </section>
  );
}

"use client";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { TriangleAlertIcon } from "lucide-react";

import type { QuadrantId, Task } from "@/lib/data";
import { overloadWarning, quadrantById } from "@/lib/quadrants";

import { Board, BoardEmpty, BoardRows } from "@/components/board/board";
import { QuadrantPlate } from "@/components/board/plate";
import { TaskRowsSkeleton } from "@/components/board/skeleton";
import { TaskRow } from "@/components/task/task-row";

import { useBoardDropTarget } from "./use-board-drop-target";

export function QuadrantBoard({
  quadrantId,
  tasks,
  loading = false,
}: {
  quadrantId: Exclude<QuadrantId, 0>;
  tasks: Task[];
  loading?: boolean;
}) {
  const { setNodeRef, targeted } = useBoardDropTarget(quadrantId);

  const style = quadrantById(quadrantId);
  if (!style) return null;
  const quadrantTasks = tasks.filter((t) => t.quadrant === quadrantId);
  const warning = overloadWarning(quadrantId, quadrantTasks.length);

  return (
    <Board
      ref={setNodeRef}
      id={`board-q${quadrantId}`}
      label={`Quadrant ${quadrantId}: ${style.label}`}
      plate={<QuadrantPlate quadrant={quadrantId} />}
      title={style.label}
      hint={style.hint}
      count={loading ? null : quadrantTasks.length}
      highlight={targeted && style.outline}
      showColumns={loading || quadrantTasks.length > 0}
      className="flex flex-col"
      notice={
        warning && (
          <div
            role="status"
            className="bg-q1/10 text-foreground border-q1/25 flex items-center gap-2 border-b px-3 py-2 text-[13px] font-medium"
          >
            <TriangleAlertIcon
              className="text-q1 size-4 shrink-0"
              aria-hidden
            />
            {warning}
          </div>
        )
      }
    >
      <SortableContext
        items={quadrantTasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        {loading ? (
          <TaskRowsSkeleton rows={2} />
        ) : quadrantTasks.length === 0 ? (
          <BoardEmpty>{style.emptyHint}</BoardEmpty>
        ) : (
          <BoardRows>
            {quadrantTasks.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </BoardRows>
        )}
      </SortableContext>
    </Board>
  );
}

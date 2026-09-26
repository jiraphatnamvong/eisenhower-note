"use client";

import { useDndContext, useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { TriangleAlertIcon } from "lucide-react";

import type { QuadrantId, Task } from "@/lib/data";
import { overloadWarning, quadrantById } from "@/lib/quadrants";

import { Board, BoardEmpty, BoardRows } from "@/components/board/board";
import { Plate } from "@/components/board/plate";
import { TaskRow } from "@/components/task/task-row";

// Drop-target outline per quadrant (literal classes for the Tailwind scan).
const OUTLINE: Record<Exclude<QuadrantId, 0>, string> = {
  1: "outline-q1",
  2: "outline-q2",
  3: "outline-q3",
  4: "outline-q4",
};

export function QuadrantBoard({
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
  // Rows are droppables too: light the board whether the pointer is over
  // its empty space or over one of its rows (routines never land here).
  const { active, over } = useDndContext();
  const overTask = over?.data.current?.task as Task | undefined;
  const activeTask = active?.data.current?.task as Task | undefined;
  const targeted =
    activeTask?.type !== "routine" &&
    (isOver ||
      (overTask?.type !== "routine" && overTask?.quadrant === quadrantId));

  const style = quadrantById(quadrantId);
  if (!style) return null;
  const quadrantTasks = tasks.filter((t) => t.quadrant === quadrantId);
  const warning = overloadWarning(quadrantId, quadrantTasks.length);

  return (
    <Board
      ref={setNodeRef}
      id={`board-q${quadrantId}`}
      label={`Quadrant ${quadrantId}: ${style.label}`}
      plate={<Plate className={style.plate}>{quadrantId}</Plate>}
      title={style.label}
      hint={style.hint}
      count={quadrantTasks.length}
      highlight={Boolean(active) && targeted && OUTLINE[quadrantId]}
      showColumns={quadrantTasks.length > 0}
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
        {quadrantTasks.length === 0 ? (
          <BoardEmpty>{style.emptyHint}</BoardEmpty>
        ) : (
          <BoardRows>
            {quadrantTasks.map((task, i) => (
              <TaskRow key={task.id} task={task} index={i} />
            ))}
          </BoardRows>
        )}
      </SortableContext>
    </Board>
  );
}

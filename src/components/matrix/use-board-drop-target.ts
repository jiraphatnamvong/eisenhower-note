"use client";

import { useDroppable } from "@dnd-kit/core";

import type { QuadrantId, Task } from "@/lib/data";
import { isRoutine } from "@/lib/routines";

/**
 * Makes a board (inbox or quadrant) a drop target and reports whether the
 * row being dragged is headed for it. Rows are droppables too, so the board
 * lights up whether the pointer is over its empty space or one of its rows;
 * routines never land in these boards.
 *
 * `active`/`over` come from useDroppable (dnd-kit's internal context) rather
 * than useDndContext, whose value changes on every pointer move and would
 * re-render every board and row for the whole drag.
 */
export function useBoardDropTarget(quadrant: QuadrantId) {
  const { setNodeRef, isOver, active, over } = useDroppable({
    id: `quadrant-${quadrant}`,
    data: { quadrant },
  });
  const dragged = active?.data.current?.task as Task | undefined;
  const overTask = over?.data.current?.task as Task | undefined;
  const targeted =
    dragged !== undefined &&
    !isRoutine(dragged) &&
    (isOver ||
      (overTask !== undefined &&
        !isRoutine(overTask) &&
        overTask.quadrant === quadrant));
  return { setNodeRef, targeted };
}

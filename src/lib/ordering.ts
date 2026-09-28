import type { QuadrantId, Task } from "@/lib/data/types";

// New rows are spaced this far apart so a fractional insert between two
// neighbours only rewrites the moved row.
export const POSITION_GAP = 1024;

/**
 * Position for a row inserted between `before` and `after` (either may be
 * null at the list edges). Positions are doubles, so midpoints have ample
 * precision at v1 scale.
 */
export function positionBetween(
  before: number | null,
  after: number | null,
): number {
  if (before === null && after === null) return POSITION_GAP;
  if (before === null) return (after as number) - POSITION_GAP;
  if (after === null) return before + POSITION_GAP;
  return (before + after) / 2;
}

/**
 * Position for `activeId` dropped onto `overId` inside `list` — the target
 * quadrant's tasks in display order, including the dragged row when it is
 * already in this quadrant. Matches dnd-kit sortable (arrayMove) semantics:
 * dragging down onto a row lands after it, dragging up lands before it.
 * `overId` null means a drop on the container background → append at the end.
 */
export function computeDropPosition(
  list: Task[],
  activeId: string,
  overId: string | null,
): number {
  const others = list.filter((t) => t.id !== activeId);
  const self = list.find((t) => t.id === activeId);
  if (others.length === 0) return self?.position ?? POSITION_GAP;

  const last = others[others.length - 1].position;
  if (overId === null || overId === activeId) return last + POSITION_GAP;

  const overIndex = others.findIndex((t) => t.id === overId);
  if (overIndex === -1) return last + POSITION_GAP;

  // Moving down past the over row inserts after it; anything else (moving
  // up, or arriving from another quadrant) inserts before it.
  const activeIndex = list.findIndex((t) => t.id === activeId);
  const movingDown =
    activeIndex !== -1 && activeIndex < list.findIndex((t) => t.id === overId);

  if (movingDown) {
    const after =
      overIndex + 1 < others.length ? others[overIndex + 1].position : null;
    return positionBetween(others[overIndex].position, after);
  }
  const before = overIndex > 0 ? others[overIndex - 1].position : null;
  return positionBetween(before, others[overIndex].position);
}

/** Where a one-off task is shown while a drag carries it into another list:
 *  its target quadrant and a provisional position there. */
export interface DragPreview {
  taskId: string;
  quadrant: QuadrantId;
  position: number;
}

/**
 * The tasks as the Matrix should draw them during a drag: the dragged task
 * moved to its preview quadrant and position, so the target list makes room
 * for it (and the source list closes the gap) before the drop.
 */
export function applyDragPreview(
  tasks: Task[],
  preview: DragPreview | null,
): Task[] {
  if (!preview) return tasks;
  return tasks.map((t) =>
    t.id === preview.taskId
      ? { ...t, quadrant: preview.quadrant, position: preview.position }
      : t,
  );
}

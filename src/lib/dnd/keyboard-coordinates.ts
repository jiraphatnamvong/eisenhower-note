import type { KeyboardCoordinateGetter } from "@dnd-kit/core";

import type { Task } from "@/lib/data/types";
import { isRoutine } from "@/lib/routines";

const MOVE_KEYS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * Keyboard DnD for the matrix (NFR-4): instead of pixel nudges, arrow keys
 * jump the dragged item straight to the next/previous drop container
 * (inbox → Q1 → … → Q4), so Space + one arrow + Space re-triages a task.
 */
export const containerKeyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  { context: { droppableContainers, droppableRects }, currentCoordinates },
) => {
  const delta = MOVE_KEYS[event.key];
  if (delta === undefined) return undefined;

  // Quadrant/inbox containers only — calendar slot cells are not part of
  // keyboard triage navigation.
  const containers = Array.from(droppableContainers.values())
    .filter((c) => typeof c.data.current?.quadrant === "number")
    .map((container) => ({
      quadrant: (container.data.current?.quadrant ?? 0) as number,
      rect: droppableRects.get(container.id),
    }))
    .filter((c): c is { quadrant: number; rect: NonNullable<typeof c.rect> } =>
      Boolean(c.rect),
    )
    .sort((a, b) => a.quadrant - b.quadrant);
  if (containers.length === 0) return undefined;

  const current = containers.findIndex(
    ({ rect }) =>
      currentCoordinates.x >= rect.left &&
      currentCoordinates.x <= rect.left + rect.width &&
      currentCoordinates.y >= rect.top &&
      currentCoordinates.y <= rect.top + rect.height,
  );

  const next =
    containers[(current + delta + containers.length) % containers.length] ??
    containers[0];
  return {
    x: next.rect.left + next.rect.width / 2,
    y: next.rect.top + Math.min(next.rect.height / 2, 60),
  };
};

/** Up/Down during a keyboard drag: aim at the next/previous row in the
 *  dragged row's list (its quadrant, or the routines lane). */
export const reorderKeyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  {
    context: { active, droppableContainers, droppableRects },
    currentCoordinates,
  },
) => {
  const delta = MOVE_KEYS[event.key];
  if (delta === undefined) return undefined;

  const activeTask = active?.data.current?.task as Task | undefined;
  if (!activeTask) return undefined;

  const siblings = Array.from(droppableContainers.values())
    .map((container) => ({
      task: container.data.current?.task as Task | undefined,
      rect: droppableRects.get(container.id),
    }))
    .filter((s): s is { task: Task; rect: NonNullable<typeof s.rect> } =>
      Boolean(
        s.task &&
        s.rect &&
        s.task.id !== activeTask.id &&
        // Routines reorder in their own lane, one-offs in their quadrant.
        isRoutine(s.task) === isRoutine(activeTask) &&
        (isRoutine(activeTask) || s.task.quadrant === activeTask.quadrant),
      ),
    )
    .sort((a, b) => a.rect.top - b.rect.top);

  const target =
    delta === 1
      ? siblings.find((s) => s.rect.top > currentCoordinates.y)
      : [...siblings].reverse().find((s) => s.rect.top < currentCoordinates.y);
  if (!target) return undefined;

  return {
    x: target.rect.left + target.rect.width / 2,
    y: target.rect.top + target.rect.height / 2,
  };
};

/** Keyboard DnD for the matrix: Up/Down reorders within the list,
 *  Left/Right jumps between inbox → Q1 → … → Q4. */
export const matrixKeyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  args,
) =>
  event.key === "ArrowUp" || event.key === "ArrowDown"
    ? reorderKeyboardCoordinates(event, args)
    : containerKeyboardCoordinates(event, args);

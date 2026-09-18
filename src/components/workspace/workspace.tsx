"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import type { QuadrantId, Task } from "@/lib/data";
import { matrixKeyboardCoordinates } from "@/lib/dnd/keyboard-coordinates";
import { taskKeys, useUpdateTask } from "@/lib/hooks/use-tasks";
import { computeDropPosition } from "@/lib/ordering";
import { isRoutine } from "@/lib/routines";

import { MatrixPane } from "./matrix-pane";
import { TaskCardBody } from "./task-card";

type Dragged = { kind: "task"; task: Task } | null;

// Cards are small targets: prefer the pointer position, fall back to rect
// intersection so the big quadrant containers still catch drags.
// Keyboard drags have no pointer coordinates: a wide inbox card translated by
// top-left leaks into the neighbouring quadrant under rectIntersection, so
// resolve by the collision rect's corner against cards, then containers.
const collisionDetection: CollisionDetection = (args) => {
  const within = pointerWithin(args);
  if (within.length > 0) return within;

  if (!args.pointerCoordinates) {
    const { collisionRect, droppableContainers, droppableRects } = args;
    const corner = { x: collisionRect.left, y: collisionRect.top };
    const underCorner = (
      pred: (c: (typeof droppableContainers)[number]) => boolean,
    ) =>
      droppableContainers
        .filter(pred)
        .filter((c) => {
          const rect = droppableRects.get(c.id);
          return (
            rect &&
            corner.x >= rect.left &&
            corner.x <= rect.left + rect.width &&
            corner.y >= rect.top &&
            corner.y <= rect.top + rect.height
          );
        })
        .map((c) => ({ id: c.id, data: { value: 1 } }));

    const cards = underCorner((c) => Boolean(c.data.current?.task));
    if (cards.length > 0) return cards;

    const hit = underCorner(
      (c) => typeof c.data.current?.quadrant === "number",
    );
    if (hit.length > 0) return hit;
  }

  return rectIntersection(args);
};

/** Matrix page (/) — inbox + quadrants with drag-triage and reorder. */
export function Workspace() {
  const queryClient = useQueryClient();
  const updateTask = useUpdateTask();
  const [dragged, setDragged] = useState<Dragged>(null);

  // Mouse/pen: small movement threshold so clicks still open the task.
  // Touch: long-press to lift, so scrolling still works (FR-B3).
  // Keyboard: focus the drag handle, Space to lift, Up/Down to reorder within
  // a list, Left/Right to jump between containers, Space to drop (NFR-4).
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: matrixKeyboardCoordinates,
    }),
  );

  function onDragStart(event: DragStartEvent) {
    const data = event.active.data.current;
    if (data?.task) setDragged({ kind: "task", task: data.task as Task });
  }

  function onDragEnd(event: DragEndEvent) {
    const data = event.active.data.current;
    const over = event.over?.data.current;
    setDragged(null);
    if (!over) return;

    const task = data?.task as Task | undefined;
    if (!task) return;

    // Neighbour lookup for fractional positions: the target list's cards in
    // display order — quadrants hold one-off tasks only; routines live in
    // their own lane (the dragged card stays in the list so
    // computeDropPosition can tell "moving down" from "moving up").
    const all = queryClient.getQueryData<Task[]>(taskKeys.all) ?? [];
    const quadrantList = (quadrant: QuadrantId) =>
      all
        .filter(
          (t) =>
            !isRoutine(t) &&
            t.quadrant === quadrant &&
            (t.status === "open" || t.status === "in_progress"),
        )
        .sort((a, b) => a.position - b.position);
    const routineList = () =>
      all
        .filter(
          (t) =>
            isRoutine(t) && (t.status === "open" || t.status === "in_progress"),
        )
        .sort((a, b) => a.position - b.position);

    // Dropped on another card → reorder (same list) or move into that
    // card's quadrant (one-off tasks only — a routine dropped on a quadrant
    // card does not join the grid).
    const overTask = over.task as Task | undefined;
    if (overTask && overTask.id !== task.id) {
      if (isRoutine(task)) {
        if (!isRoutine(overTask)) return; // routines only reorder in the lane
        updateTask.mutate({
          id: task.id,
          patch: {
            position: computeDropPosition(routineList(), task.id, overTask.id),
          },
        });
        return;
      }
      if (isRoutine(overTask)) return; // lane cards are not drop targets
      const patch =
        overTask.quadrant === task.quadrant
          ? {
              position: computeDropPosition(
                quadrantList(task.quadrant),
                task.id,
                overTask.id,
              ),
            }
          : {
              quadrant: overTask.quadrant,
              position: computeDropPosition(
                quadrantList(overTask.quadrant),
                task.id,
                overTask.id,
              ),
            };
      updateTask.mutate({ id: task.id, patch });
      return;
    }

    if (isRoutine(task)) return; // quadrant containers are not routine targets

    const quadrant = over.quadrant as QuadrantId | undefined;
    if (quadrant !== undefined && quadrant !== task.quadrant) {
      // Optimistic cache update lives in useUpdateTask (rollback on error).
      updateTask.mutate({
        id: task.id,
        patch: {
          quadrant,
          position: computeDropPosition(quadrantList(quadrant), task.id, null),
        },
      });
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragged(null)}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) =>
            `Picked up "${(active.data.current?.task as Task | undefined)?.title ?? "item"}".`,
          onDragOver: () => undefined,
          onDragEnd: ({ over }) => (over ? "Dropped." : "Drop cancelled."),
          onDragCancel: () => "Drag cancelled. Item is back in place.",
        },
      }}
    >
      <MatrixPane />

      <DragOverlay dropAnimation={null}>
        {dragged?.kind === "task" && (
          <div className="bg-card ring-primary/30 rotate-2 rounded-md border px-3 py-2 text-sm shadow-xl ring-2">
            <TaskCardBody task={dragged.task} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

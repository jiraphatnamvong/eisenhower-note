"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Over,
} from "@dnd-kit/core";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import type { QuadrantId, Task } from "@/lib/data";
import { matrixKeyboardCoordinates } from "@/lib/dnd/keyboard-coordinates";
import { taskKeys, useUpdateTask } from "@/lib/hooks/use-tasks";
import {
  applyDragPreview,
  computeDropPosition,
  type DragPreview,
} from "@/lib/ordering";
import { isRoutine } from "@/lib/routines";
import { TaskRowOverlay } from "@/components/task/task-row";
import { TaskRowDataProvider } from "@/components/task/task-row-data";

import { MatrixLayout } from "./matrix-layout";
import { DragPreviewContext } from "./drag-preview";
import { matrixCollisionDetection } from "./drag-collision";

type Dragged = { kind: "task"; task: Task } | null;

const isActive = (t: Task) => t.status === "open" || t.status === "in_progress";
const byPosition = (a: Task, b: Task) => a.position - b.position;

/** A board's one-off tasks in display order (routines have their own lane). */
function quadrantList(tasks: Task[], quadrant: QuadrantId): Task[] {
  return tasks
    .filter((t) => !isRoutine(t) && t.quadrant === quadrant && isActive(t))
    .sort(byPosition);
}

function routineList(tasks: Task[]): Task[] {
  return tasks.filter((t) => isRoutine(t) && isActive(t)).sort(byPosition);
}

/** The board a one-off task is dragged over, and the row it's over (if
 *  any). null for the routines lane, which one-off tasks can't enter. */
function dropTarget(
  over: Over | null,
): { quadrant: QuadrantId; overId: string | null } | null {
  const overTask = over?.data.current?.task as Task | undefined;
  if (overTask) {
    return isRoutine(overTask)
      ? null
      : { quadrant: overTask.quadrant, overId: overTask.id };
  }
  const quadrant = over?.data.current?.quadrant;
  return typeof quadrant === "number"
    ? { quadrant: quadrant as QuadrantId, overId: null }
    : null;
}

/** Matrix page (/) — inbox + quadrants with drag-triage and reorder. */
export function MatrixScreen() {
  const queryClient = useQueryClient();
  const updateTask = useUpdateTask();
  const [dragged, setDragged] = useState<Dragged>(null);
  // Where a task dragged into another board is drawn until it's dropped (and
  // until its save lands, so it never flashes back). A ref mirrors it for the
  // drag handlers, which can run before React re-renders.
  const [preview, setPreviewState] = useState<DragPreview | null>(null);
  const previewRef = useRef<DragPreview | null>(null);
  const setPreview = (next: DragPreview | null) => {
    previewRef.current = next;
    setPreviewState(next);
  };
  // Moving a row between boards changes board heights (a lot on phones,
  // where boards stack), which can put the pointer over another board for a
  // frame. Ignore further moves until the layout has settled.
  const settling = useRef(false);

  const cachedTasks = () =>
    queryClient.getQueryData<Task[]>(taskKeys.all) ?? [];

  // Mouse/pen: small movement threshold so clicks still open the task.
  // Touch: long-press to lift, so scrolling still works.
  // Keyboard: focus the drag handle, Space to lift, Up/Down to reorder within
  // a list, Left/Right to jump between containers, Space to drop.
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

  /** A one-off task crossing into another board: draw it there, so that
   *  board's rows make room. Moves within one board are left to dnd-kit's
   *  sortable, which already animates them. */
  function onDragOver(event: DragOverEvent) {
    const task = event.active.data.current?.task as Task | undefined;
    if (!task || isRoutine(task) || settling.current) return;
    const target = dropTarget(event.over);
    if (!target || target.overId === task.id) return;

    const original = cachedTasks().find((t) => t.id === task.id);
    if (!original) return;
    const shownQuadrant = previewRef.current?.quadrant ?? original.quadrant;
    if (target.quadrant === shownQuadrant) return;

    const shown = applyDragPreview(cachedTasks(), previewRef.current);
    const others = quadrantList(shown, target.quadrant).filter(
      (t) => t.id !== task.id,
    );
    setPreview({
      taskId: task.id,
      quadrant: target.quadrant,
      position: computeDropPosition(others, task.id, target.overId),
    });
    settling.current = true;
    requestAnimationFrame(() => {
      settling.current = false;
    });
  }

  function onDragEnd(event: DragEndEvent) {
    setDragged(null);
    const current = previewRef.current;
    const clear = () => setPreview(null);
    const task = event.active.data.current?.task as Task | undefined;
    if (!task || !event.over) return clear();

    if (isRoutine(task)) {
      // Routines only reorder within their lane.
      clear();
      const overTask = event.over.data.current?.task as Task | undefined;
      if (!overTask || overTask.id === task.id || !isRoutine(overTask)) return;
      updateTask.mutate({
        id: task.id,
        patch: {
          position: computeDropPosition(
            routineList(cachedTasks()),
            task.id,
            overTask.id,
          ),
        },
      });
      return;
    }

    const original = cachedTasks().find((t) => t.id === task.id);
    const target = dropTarget(event.over);
    if (!original || !target) return clear();

    // Where it lands, judged on the lists as drawn (preview included), so
    // the drop matches what the user saw.
    const shownQuadrant = current?.quadrant ?? original.quadrant;
    let quadrant: QuadrantId;
    let position: number;
    if (
      target.overId === task.id ||
      (target.overId === null && target.quadrant === shownQuadrant)
    ) {
      // Dropped on itself or on its own board's background: it stays where
      // it's drawn.
      if (!current) return clear();
      ({ quadrant, position } = current);
    } else {
      const shown = applyDragPreview(cachedTasks(), current);
      quadrant = target.quadrant;
      position = computeDropPosition(
        quadrantList(shown, quadrant),
        task.id,
        target.overId,
      );
    }
    if (quadrant === original.quadrant && position === original.position) {
      return clear();
    }

    // Keep drawing it at its new place until the save lands (the cache's
    // optimistic patch follows a tick later); on failure it snaps back.
    setPreview({ taskId: task.id, quadrant, position });
    updateTask.mutate(
      {
        id: task.id,
        patch:
          quadrant === original.quadrant
            ? { position }
            : { quadrant, position },
      },
      { onSettled: clear },
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={matrixCollisionDetection}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        setDragged(null);
        setPreview(null);
      }}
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
      <TaskRowDataProvider>
        <DragPreviewContext.Provider value={preview}>
          <MatrixLayout />
        </DragPreviewContext.Provider>

        <DragOverlay dropAnimation={null}>
          {dragged?.kind === "task" && <TaskRowOverlay task={dragged.task} />}
        </DragOverlay>
      </TaskRowDataProvider>
    </DndContext>
  );
}

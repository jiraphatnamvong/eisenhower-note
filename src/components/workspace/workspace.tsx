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
import { useState } from "react";

import { CalendarPane } from "@/components/calendar/calendar-pane";
import { SchedulePicker } from "@/components/calendar/schedule-picker";
import { OfflineOverlay } from "@/components/offline-overlay";
import { CommandPalette } from "@/components/palette/command-palette";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  DEFAULT_DURATION_MIN,
  slotStart,
  type ExpandedBlock,
} from "@/lib/calendar";
import type { QuadrantId, Task } from "@/lib/data";
import { containerKeyboardCoordinates } from "@/lib/dnd/keyboard-coordinates";
import { useMoveBlock, useScheduleTask } from "@/lib/hooks/use-blocks";
import { useUpdateTask } from "@/lib/hooks/use-tasks";
import { useUIStore } from "@/lib/store/ui";
import { cn } from "@/lib/utils";

import { AppHeader } from "./app-header";
import { MatrixPane } from "./matrix-pane";
import { TaskCardBody } from "./task-card";
import { TaskSheet } from "./task-sheet";

export type WorkspaceNotice = "not-configured" | "connection-error" | null;

type Dragged =
  { kind: "task"; task: Task } | { kind: "block"; block: ExpandedBlock } | null;

// Slot cells are small: prefer the pointer position, fall back to rect
// intersection so the big quadrant containers still catch drags.
// Keyboard drags have no pointer coordinates: a wide inbox card translated by
// top-left leaks into the neighbouring quadrant under rectIntersection, so
// resolve by the collision rect's center against quadrant containers.
const collisionDetection: CollisionDetection = (args) => {
  const within = pointerWithin(args);
  if (within.length > 0) return within;

  if (!args.pointerCoordinates) {
    // Keyboard drags: the coordinate getter aims the collision rect's
    // top-left corner at the target container — resolve against that corner,
    // not the center (a wide inbox card's center leaks into the next column).
    const { collisionRect, droppableContainers, droppableRects } = args;
    const corner = { x: collisionRect.left, y: collisionRect.top };
    const hit = droppableContainers
      .filter((c) => typeof c.data.current?.quadrant === "number")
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
    if (hit.length > 0) return hit;
  }

  return rectIntersection(args);
};

export function Workspace({
  userEmail,
  notice = null,
}: {
  userEmail: string | null;
  notice?: WorkspaceNotice;
}) {
  const mobileTab = useUIStore((s) => s.mobileTab);
  const setMobileTab = useUIStore((s) => s.setMobileTab);
  const updateTask = useUpdateTask();
  const scheduleTask = useScheduleTask();
  const moveBlock = useMoveBlock();
  const [dragged, setDragged] = useState<Dragged>(null);

  // Mouse/pen: small movement threshold so clicks still open the task.
  // Touch: long-press to lift, so scrolling still works (FR-B3).
  // Keyboard: focus the drag handle, Space to lift, arrows jump between
  // containers, Space to drop (NFR-4).
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: containerKeyboardCoordinates,
    }),
  );

  function onDragStart(event: DragStartEvent) {
    const data = event.active.data.current;
    if (data?.task) setDragged({ kind: "task", task: data.task as Task });
    else if (data?.block)
      setDragged({ kind: "block", block: data.block as ExpandedBlock });
  }

  function onDragEnd(event: DragEndEvent) {
    const data = event.active.data.current;
    const over = event.over?.data.current;
    setDragged(null);
    if (!over) return;

    const task = data?.task as Task | undefined;
    const block = data?.block as ExpandedBlock | undefined;

    if (over.type === "slot") {
      // Timeboxing (FR-C2) or moving a block (FR-C4).
      const start = slotStart(new Date(`${over.day}T00:00:00`), over.hour);
      if (task) {
        scheduleTask.mutate({
          taskId: task.id,
          start,
          durationMin: task.est_minutes ?? DEFAULT_DURATION_MIN,
        });
      } else if (block) {
        const durationMs =
          block.occurrenceEnd.getTime() - block.occurrenceStart.getTime();
        moveBlock.mutate({
          id: block.id,
          start,
          end: new Date(start.getTime() + durationMs),
        });
      }
      return;
    }

    const quadrant = over.quadrant as QuadrantId | undefined;
    if (task && quadrant !== undefined && quadrant !== task.quadrant) {
      // Optimistic cache update lives in useUpdateTask (rollback on error).
      updateTask.mutate({ id: task.id, patch: { quadrant } });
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
      <div className="bg-muted/40 text-foreground flex h-dvh flex-col overflow-hidden">
        <AppHeader userEmail={userEmail} />

        {/* Pane switcher — phones/tablets only (FR-B1). ToggleGroup, not
            Tabs: it switches panes but owns no tab panels. */}
        <ToggleGroup
          type="single"
          value={mobileTab}
          onValueChange={(v) => v && setMobileTab(v as "matrix" | "calendar")}
          className="bg-card grid w-full shrink-0 grid-cols-2 gap-0 rounded-none border-b lg:hidden"
          spacing={0}
        >
          <ToggleGroupItem
            value="matrix"
            variant="default"
            className="data-[state=on]:border-primary data-[state=on]:text-primary min-h-11 rounded-none border-b-2 border-transparent bg-transparent shadow-none data-[state=on]:bg-transparent"
          >
            Matrix
          </ToggleGroupItem>
          <ToggleGroupItem
            value="calendar"
            variant="default"
            className="data-[state=on]:border-primary data-[state=on]:text-primary min-h-11 rounded-none border-b-2 border-transparent bg-transparent shadow-none data-[state=on]:bg-transparent"
          >
            Calendar
          </ToggleGroupItem>
        </ToggleGroup>

        <main className="flex min-h-0 flex-1">
          <section
            aria-label="Matrix"
            className={cn(
              "min-h-0 w-full flex-col border-r lg:flex lg:w-[46%] xl:w-1/2",
              mobileTab === "matrix" ? "flex" : "hidden",
            )}
          >
            <MatrixPane notice={notice} />
          </section>
          <section
            aria-label="Calendar"
            className={cn(
              "bg-card min-h-0 w-full flex-col lg:flex lg:w-[54%] xl:w-1/2",
              mobileTab === "calendar" ? "flex" : "hidden",
            )}
          >
            <CalendarPane />
          </section>
        </main>

        <TaskSheet />
        <SchedulePicker />
        <CommandPalette />
        <OfflineOverlay />
      </div>

      <DragOverlay dropAnimation={null}>
        {dragged?.kind === "task" && (
          <div className="bg-card ring-primary/30 rotate-2 rounded-md border px-3 py-2 text-sm shadow-xl ring-2">
            <TaskCardBody task={dragged.task} />
          </div>
        )}
        {dragged?.kind === "block" && (
          <div className="bg-primary/90 text-primary-foreground rotate-2 rounded-md border px-2 py-1 text-xs font-medium shadow-xl">
            Scheduled block
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

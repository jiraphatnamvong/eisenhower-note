"use client";

import { useDndContext, useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { InboxIcon, RepeatIcon } from "lucide-react";

import type { Task } from "@/lib/data";
import { useTasks } from "@/lib/hooks/use-tasks";
import { useTasksRealtime } from "@/lib/hooks/use-tasks-realtime";
import { QUADRANTS } from "@/lib/quadrants";
import { isRoutine } from "@/lib/routines";
import { cn } from "@/lib/utils";

import { Board, BoardEmpty, BoardRows, Plate } from "@/components/board/board";
import { QuickAdd } from "./quick-add";
import { QuadrantBoard } from "./quadrant-board";
import { TaskRow } from "@/components/task/task-row";

// The DndContext lives in MatrixScreen so rows can drop between boards and
// reorder within them.
export function MatrixLayout() {
  const tasksQuery = useTasks();
  useTasksRealtime();

  const tasks = tasksQuery.data ?? [];
  // Sort by position so optimistic reorder patches show immediately (the
  // cached array order only refreshes on the next fetch).
  const active = tasks
    .filter((t) => t.status === "open" || t.status === "in_progress")
    .sort((a, b) => a.position - b.position);
  // Routines are recurring commitments, not decisions — they live in their
  // own lane, out of the priority grid (2026-09: no 5th quadrant).
  const routines = active.filter(isRoutine);
  const oneOff = active.filter((t) => !isRoutine(t));
  const inbox = oneOff.filter((t) => t.quadrant === 0);

  return (
    // One scroll container for the whole page: no nested scroll boxes, so
    // boards never clip rows and drags never scroll a list under its band.
    <div className="relative min-h-0 flex-1 overflow-y-auto">
      <BoardIndex
        inbox={inbox.length}
        tasks={oneOff}
        routines={routines.length}
      />

      <div className="mx-auto flex w-full max-w-[92rem] flex-col gap-3 p-3 sm:gap-4 sm:p-4 xl:grid xl:grid-cols-[minmax(0,23rem)_minmax(0,1fr)] xl:items-start xl:p-5">
        {/* Below xl this wrapper dissolves so routines can sit last. */}
        <div className="contents xl:flex xl:flex-col xl:gap-4">
          <InboxSection tasks={inbox} />
          {routines.length > 0 && <RoutinesSection tasks={routines} />}
        </div>

        <div className="order-2 grid gap-3 sm:gap-4 lg:grid-cols-2">
          {([1, 2, 3, 4] as const).map((id) => (
            <QuadrantBoard key={id} quadrantId={id} tasks={oneOff} />
          ))}
        </div>

        {tasksQuery.isError && (
          <div
            role="alert"
            className="border-destructive/40 bg-destructive/10 order-4 flex items-center justify-between gap-3 rounded-[4px] border px-3 py-2 text-sm xl:col-span-2"
          >
            <span>Couldn’t load tasks: {tasksQuery.error.message}</span>
            <button
              className="min-h-11 font-semibold underline underline-offset-4"
              onClick={() => tasksQuery.refetch()}
            >
              Retry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function InboxSection({ tasks }: { tasks: Task[] }) {
  const { setNodeRef, isOver } = useDroppable({
    id: "quadrant-0",
    data: { quadrant: 0 },
  });
  const { active, over } = useDndContext();
  const overTask = over?.data.current?.task as Task | undefined;
  const targeted =
    (active?.data.current?.task as Task | undefined)?.type !== "routine" &&
    (isOver || (overTask?.type !== "routine" && overTask?.quadrant === 0));

  return (
    <Board
      ref={setNodeRef}
      id="board-inbox"
      label="Inbox"
      plate={
        <Plate className="text-band-foreground ring-1 ring-white/40 ring-inset">
          <InboxIcon className="size-4" />
        </Plate>
      }
      title="Inbox"
      titleAs="h2"
      hint="unsorted"
      count={tasks.length}
      highlight={Boolean(active) && targeted && "outline-foreground/60"}
      className="order-1"
    >
      <QuickAdd />
      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        {tasks.length === 0 ? (
          <BoardEmpty>
            Inbox zero — dump a thought above, sort it later.
          </BoardEmpty>
        ) : (
          <BoardRows>
            {tasks.map((task, i) => (
              <TaskRow key={task.id} task={task} index={i} />
            ))}
          </BoardRows>
        )}
      </SortableContext>
    </Board>
  );
}

/** Recurring commitments live here — sortable among themselves, but the lane
 *  is not a drop target and routines can't drop into quadrants (a routine's
 *  cadence, not a priority box, defines it). */
function RoutinesSection({ tasks }: { tasks: Task[] }) {
  return (
    <Board
      id="board-routines"
      label="Routines"
      plate={
        <Plate className="text-band-foreground ring-1 ring-white/40 ring-inset">
          <RepeatIcon className="size-4" />
        </Plate>
      }
      title="Routines"
      titleAs="h2"
      hint="daily + weekly"
      count={tasks.length}
      showColumns
      className="order-3"
    >
      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <BoardRows>
          {tasks.map((task, i) => (
            <TaskRow key={task.id} task={task} index={i} />
          ))}
        </BoardRows>
      </SortableContext>
    </Board>
  );
}

/** Phones and tablets stack the boards; this sticky index jumps between
 *  them and keeps every board's load in view. */
function BoardIndex({
  inbox,
  tasks,
  routines,
}: {
  inbox: number;
  tasks: Task[];
  routines: number;
}) {
  const items = [
    { href: "#board-inbox", label: "Inbox", count: inbox, plate: null },
    ...QUADRANTS.map((q) => ({
      href: `#board-q${q.id}`,
      label: q.label,
      count: tasks.filter((t) => t.quadrant === q.id).length,
      plate: { id: q.id, className: q.dot },
    })),
    ...(routines > 0
      ? [
          {
            href: "#board-routines",
            label: "Routines",
            count: routines,
            plate: null,
          },
        ]
      : []),
  ];

  return (
    <nav
      aria-label="Boards"
      className="bg-background/95 sticky top-0 z-10 border-b backdrop-blur-sm lg:hidden"
    >
      <ul className="flex [scrollbar-width:none] gap-1 overflow-x-auto px-3 py-1.5">
        {items.map((item) => (
          <li key={item.href} className="shrink-0">
            <a
              href={item.href}
              className="hover:bg-muted focus-visible:ring-ring font-condensed flex min-h-11 items-center gap-1.5 rounded-[3px] px-2 text-[13px] font-semibold tracking-[0.03em] uppercase outline-none focus-visible:ring-2"
            >
              {item.plate && (
                <span
                  aria-hidden
                  className={cn(
                    "grid size-5 place-items-center rounded-[2px] text-[12px] font-bold text-white",
                    item.plate.className,
                  )}
                >
                  {item.plate.id}
                </span>
              )}
              <span className={cn(item.plate && "sr-only sm:not-sr-only")}>
                {item.label}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {item.count}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

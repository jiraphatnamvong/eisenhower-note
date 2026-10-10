"use client";

import { useTasks } from "@/lib/hooks/use-tasks";
import { applyDragPreview } from "@/lib/ordering";
import { isRoutine } from "@/lib/routines";
import { LoadingStatus } from "@/components/board/skeleton";

import { useDragPreview } from "./drag-preview";

import { QuadrantBoard } from "./quadrant-board";
import { InboxBoard } from "./inbox-board";
import { RoutinesBoard } from "./routines-board";
import { BoardIndex } from "./board-index";

// The DndContext lives in MatrixScreen so rows can drop between boards and
// reorder within them.
export function MatrixLayout() {
  const tasksQuery = useTasks();
  const preview = useDragPreview();
  // Until the first fetch lands, boards show placeholder rows rather than
  // their empty notes: "nothing here" would be a claim we can't make yet.
  const loading = tasksQuery.isPending;

  // During a drag into another board, draw the task where it would land so
  // the other rows make room for it.
  const tasks = applyDragPreview(tasksQuery.data ?? [], preview);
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
      <LoadingStatus loading={loading}>Loading tasks…</LoadingStatus>
      <BoardIndex
        inbox={inbox.length}
        tasks={oneOff}
        routines={routines.length}
        loading={loading}
      />

      <div className="mx-auto flex w-full max-w-[92rem] flex-col gap-3 p-3 sm:gap-4 sm:p-4 xl:grid xl:grid-cols-[minmax(0,23rem)_minmax(0,1fr)] xl:items-start xl:p-5">
        {/* Below xl this wrapper dissolves so routines can sit last. */}
        <div className="contents xl:flex xl:flex-col xl:gap-4">
          <InboxBoard tasks={inbox} loading={loading} />
          {routines.length > 0 && <RoutinesBoard tasks={routines} />}
        </div>

        <div className="order-2 grid gap-3 sm:gap-4 lg:grid-cols-2">
          {([1, 2, 3, 4] as const).map((id) => (
            <QuadrantBoard
              key={id}
              quadrantId={id}
              tasks={oneOff}
              loading={loading}
            />
          ))}
        </div>

        {tasksQuery.isError && !tasksQuery.data && (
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

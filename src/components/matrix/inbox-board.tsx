"use client";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { InboxIcon } from "lucide-react";

import type { Task } from "@/lib/data";
import { Board, BoardEmpty, BoardRows } from "@/components/board/board";
import { OutlinedPlate } from "@/components/board/plate";
import { TaskRowsSkeleton } from "@/components/board/skeleton";
import { TaskRow } from "@/components/task/task-row";

import { QuickAdd } from "./quick-add";
import { useBoardDropTarget } from "./use-board-drop-target";

export function InboxBoard({
  tasks,
  loading = false,
}: {
  tasks: Task[];
  loading?: boolean;
}) {
  const { setNodeRef, targeted } = useBoardDropTarget(0);

  return (
    <Board
      ref={setNodeRef}
      id="board-inbox"
      label="Inbox"
      plate={
        <OutlinedPlate>
          <InboxIcon className="size-4" />
        </OutlinedPlate>
      }
      title="Inbox"
      titleAs="h2"
      hint="unsorted"
      count={loading ? null : tasks.length}
      highlight={targeted && "outline-foreground/60"}
      className="order-1"
    >
      <QuickAdd />
      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        {loading ? (
          <TaskRowsSkeleton rows={3} />
        ) : tasks.length === 0 ? (
          <BoardEmpty>
            Inbox zero — dump a thought above, sort it later.
          </BoardEmpty>
        ) : (
          <BoardRows>
            {tasks.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </BoardRows>
        )}
      </SortableContext>
    </Board>
  );
}

"use client";

import { useDndContext, useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { InboxIcon } from "lucide-react";

import type { Task } from "@/lib/data";
import { Board, BoardEmpty, BoardRows } from "@/components/board/board";
import { OutlinedPlate } from "@/components/board/plate";
import { TaskRow } from "@/components/task/task-row";

import { QuickAdd } from "./quick-add";

export function InboxBoard({ tasks }: { tasks: Task[] }) {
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
        <OutlinedPlate>
          <InboxIcon className="size-4" />
        </OutlinedPlate>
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

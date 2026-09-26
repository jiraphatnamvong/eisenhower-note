"use client";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { RepeatIcon } from "lucide-react";

import type { Task } from "@/lib/data";
import { Board, BoardRows } from "@/components/board/board";
import { OutlinedPlate } from "@/components/board/plate";
import { TaskRow } from "@/components/task/task-row";

/** Recurring commitments live here — sortable among themselves, but the lane
 *  is not a drop target and routines can't drop into quadrants (a routine's
 *  cadence, not a priority box, defines it). */
export function RoutinesBoard({ tasks }: { tasks: Task[] }) {
  return (
    <Board
      id="board-routines"
      label="Routines"
      plate={
        <OutlinedPlate>
          <RepeatIcon className="size-4" />
        </OutlinedPlate>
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

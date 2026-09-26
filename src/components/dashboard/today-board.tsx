"use client";

import { format } from "date-fns";
import { ClockIcon, RepeatIcon } from "lucide-react";
import { Fragment } from "react";

import { useNowMinute } from "@/lib/hooks/use-now-minute";
import { Checkbox } from "@/components/ui/checkbox";
import { Board, BoardEmpty } from "@/components/board/board";
import { OutlinedPlate, Plate } from "@/components/board/plate";
import {
  blockDisplayState,
  blockTimeRange,
  type ExpandedBlock,
} from "@/lib/calendar";
import type { Task } from "@/lib/data";
import {
  useCompleteOccurrence,
  useUncompleteOccurrence,
} from "@/lib/hooks/use-completions";
import { quadrantById, TITLE_WEIGHT } from "@/lib/quadrants";
import { isRoutine } from "@/lib/routines";
import { useUIStore } from "@/lib/store/ui";
import { cn } from "@/lib/utils";

export function TodayBoard({
  blocks,
  routines,
  tasksById,
  isDoneToday,
  todayStr,
}: {
  blocks: ExpandedBlock[];
  routines: Task[];
  tasksById: Map<string, Task>;
  isDoneToday: (task: Task) => boolean;
  todayStr: string;
}) {
  const nowMinute = useNowMinute();
  const completeOccurrence = useCompleteOccurrence();
  const uncompleteOccurrence = useUncompleteOccurrence();
  const doneCount = routines.filter(isDoneToday).length;

  const firstAhead = nowMinute
    ? blocks.findIndex((b) => b.occurrenceStart > nowMinute)
    : -1;
  // Before the first timebox ahead — or after the last one once the whole
  // day is behind you (the end-of-day view).
  const nowIndex = firstAhead === -1 ? blocks.length : firstAhead;

  function toggleRoutine(task: Task, checked: boolean | "indeterminate") {
    const args = { taskId: task.id, date: todayStr };
    if (checked === true) completeOccurrence.mutate(args);
    else uncompleteOccurrence.mutate(args);
  }

  return (
    <Board
      label="Today at a glance"
      title="Today at a glance"
      titleAs="h2"
      plate={
        <OutlinedPlate>
          <ClockIcon className="size-4" />
        </OutlinedPlate>
      }
      count={blocks.length}
    >
      {blocks.length === 0 && routines.length === 0 ? (
        <BoardEmpty>
          Nothing scheduled today — give a task a time from its{" "}
          <span className="font-condensed font-semibold">--:--</span> cell on
          the Matrix.
        </BoardEmpty>
      ) : (
        <>
          {blocks.length > 0 && (
            <ul className="divide-y">
              {blocks.map((block, i) => (
                <Fragment
                  key={`${block.id}-${block.occurrenceStart.getTime()}`}
                >
                  {nowMinute && i === nowIndex && (
                    <NowDivider now={nowMinute} />
                  )}
                  <TimeboxRow
                    block={block}
                    task={tasksById.get(block.task_id)}
                    past={
                      nowMinute !== null && block.occurrenceEnd <= nowMinute
                    }
                    running={
                      nowMinute !== null &&
                      block.occurrenceStart <= nowMinute &&
                      block.occurrenceEnd > nowMinute
                    }
                  />
                </Fragment>
              ))}
              {nowMinute && nowIndex === blocks.length && (
                <NowDivider now={nowMinute} />
              )}
            </ul>
          )}

          {routines.length > 0 && (
            <>
              <div className="bg-muted/70 flex h-8 items-center gap-2 border-y px-3">
                <h3 className="font-condensed text-[13px] font-bold tracking-[0.04em] uppercase">
                  Routines
                </h3>
                <span className="font-condensed text-muted-foreground ml-auto text-[13px] font-semibold tabular-nums">
                  {doneCount} of {routines.length} done
                </span>
              </div>
              <ul className="divide-y">
                {routines.map((task) => (
                  <RoutineRow
                    key={task.id}
                    task={task}
                    doneToday={isDoneToday(task)}
                    onToggle={(checked) => toggleRoutine(task, checked)}
                  />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </Board>
  );
}

function NowDivider({ now }: { now: Date }) {
  return (
    <li aria-hidden className="flex items-center gap-2 px-3 py-1.5">
      <span className="bg-foreground text-background font-condensed rounded-[2px] px-1 text-[12px] leading-[18px] font-bold tabular-nums">
        {format(now, "HH:mm")}
      </span>
      <span className="bg-foreground h-0.5 flex-1" />
    </li>
  );
}

function TimeboxRow({
  block,
  task,
  past,
  running,
}: {
  block: ExpandedBlock;
  task: Task | undefined;
  past: boolean;
  running: boolean;
}) {
  const q = task ? quadrantById(task.quadrant) : undefined;
  const openTask = useUIStore((s) => s.openTask);
  const settled = past || blockDisplayState(task, false) !== "active";

  return (
    <li>
      <button
        type="button"
        onClick={() => openTask(block.task_id)}
        className="hover:bg-muted/70 focus-visible:ring-ring flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
      >
        <span
          className={cn(
            "font-condensed flex h-9 w-14 shrink-0 items-center justify-center rounded-[3px] text-[15px] font-bold tabular-nums",
            settled
              ? "bg-muted text-muted-foreground"
              : "bg-signal text-signal-foreground",
          )}
        >
          {format(block.occurrenceStart, "HH:mm")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5">
            {task && isRoutine(task) ? (
              <RepeatIcon
                className="text-muted-foreground size-3.5 shrink-0"
                aria-hidden
              />
            ) : (
              q && (
                <Plate className={cn("size-[18px] text-[12px]", q.plate)}>
                  {q.id}
                </Plate>
              )
            )}
            <span
              className={cn(
                "truncate text-[15px]",
                task && !isRoutine(task)
                  ? TITLE_WEIGHT[task.quadrant]
                  : "font-medium",
                settled && "text-muted-foreground",
              )}
            >
              {task?.title ?? "Untitled"}
            </span>
          </span>
          <span className="font-condensed text-muted-foreground flex items-center gap-2 text-xs font-semibold tabular-nums">
            {blockTimeRange(block.occurrenceStart, block.occurrenceEnd)}
            {running && (
              <span className="text-foreground tracking-[0.04em] uppercase">
                On now
              </span>
            )}
          </span>
        </span>
      </button>
    </li>
  );
}

function RoutineRow({
  task,
  doneToday,
  onToggle,
}: {
  task: Task;
  doneToday: boolean;
  onToggle: (checked: boolean | "indeterminate") => void;
}) {
  const openTask = useUIStore((s) => s.openTask);
  return (
    <li className="flex items-stretch">
      {/* The whole 44px cell is the hit area; the label forwards clicks. */}
      <label className="grid w-11 shrink-0 cursor-pointer place-items-center">
        <Checkbox
          aria-label={`Mark "${task.title}" done today`}
          checked={doneToday}
          onCheckedChange={onToggle}
          className="border-foreground/40 size-[18px] rounded-[3px]"
        />
      </label>
      <button
        type="button"
        onClick={() => openTask(task.id)}
        className={cn(
          "hover:bg-muted/70 focus-visible:ring-ring flex min-h-11 min-w-0 flex-1 items-center gap-2 pr-3 text-left text-[15px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset",
          doneToday && "text-muted-foreground line-through",
        )}
      >
        <RepeatIcon
          className="text-muted-foreground size-3.5 shrink-0"
          aria-hidden
        />
        <span className="truncate">{task.title}</span>
      </button>
    </li>
  );
}

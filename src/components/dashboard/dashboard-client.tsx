"use client";

import { useQueryClient } from "@tanstack/react-query";
import { addDays, format, isToday, startOfDay, startOfWeek } from "date-fns";
import {
  CalendarClockIcon,
  ClockIcon,
  InboxIcon,
  DownloadIcon,
  FileJsonIcon,
  FileTextIcon,
  RepeatIcon,
  TriangleAlertIcon,
  UploadIcon,
} from "lucide-react";
import { Fragment, useMemo, useRef } from "react";
import { toast } from "sonner";

import { useNowMinute } from "@/components/calendar/now-band";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Board, BoardEmpty, Plate } from "@/components/workspace/board";
import { TITLE_WEIGHT } from "@/components/workspace/task-card";
import {
  blockDisplayState,
  blockTimeRange,
  expandBlocks,
  type ExpandedBlock,
} from "@/lib/calendar";
import { exportIcs, exportJson, exportMarkdown, importJson } from "@/lib/data";
import type { Task } from "@/lib/data";
import { useBlocks } from "@/lib/hooks/use-blocks";
import {
  useCompleteOccurrence,
  useCompletions,
  useUncompleteOccurrence,
} from "@/lib/hooks/use-completions";
import { useTasks } from "@/lib/hooks/use-tasks";
import { useTasksRealtime } from "@/lib/hooks/use-tasks-realtime";
import { quadrantById } from "@/lib/quadrants";
import { completionSet, isRoutine, routineDoneToday } from "@/lib/routines";
import { useUIStore } from "@/lib/store/ui";
import { cn } from "@/lib/utils";

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const BAND_GLYPH = "text-band-foreground ring-1 ring-white/40 ring-inset";

/** Dashboard (/dashboard) — the end-of-day check: a deadline rail from what
 *  slipped to the week ahead, today's timeboxes and routines beside it. */
export function DashboardClient() {
  useTasksRealtime();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const now = new Date();
  const todayStr = format(now, "yyyy-MM-dd");
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const dayStart = startOfDay(now);
  const dayEnd = addDays(dayStart, 1);

  const { data: tasks } = useTasks();
  const { data: blocks } = useBlocks(weekStart);
  const { data: completions } = useCompletions(
    weekStart,
    addDays(weekStart, 7),
  );

  const tasksById = useMemo(
    () => new Map((tasks ?? []).map((t) => [t.id, t])),
    [tasks],
  );

  // ── Due & overdue ────────────────────────────────────────────────────
  const openTasks = (tasks ?? []).filter((t) => t.status !== "done");
  const overdue = openTasks
    .filter((t) => t.deadline !== null && t.deadline < todayStr)
    .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""));
  const upcomingDays = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(dayStart, i);
    const dayStr = format(day, "yyyy-MM-dd");
    const label =
      i === 0 ? "Today" : i === 1 ? "Tomorrow" : format(day, "EEEE");
    const due = openTasks
      .filter((t) => t.deadline === dayStr)
      .sort((a, b) => a.title.localeCompare(b.title));
    return { day, dayStr, label, isToday: i === 0, due };
  }).filter((d) => d.due.length > 0);

  // ── Today at a glance ────────────────────────────────────────────────
  const todaysBlocks = expandBlocks(blocks ?? [], dayStart, dayEnd, tasksById)
    .filter((b) => isToday(b.occurrenceStart))
    .sort((a, b) => a.occurrenceStart.getTime() - b.occurrenceStart.getTime());
  const routines = openTasks.filter(isRoutine);
  const doneSet = completionSet(completions ?? []);

  return (
    <div className="relative min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto grid w-full max-w-[80rem] gap-3 p-3 sm:gap-4 sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <header className="flex flex-wrap items-baseline gap-x-3 lg:col-span-2">
          <h1 className="font-condensed text-2xl font-bold tracking-[0.01em]">
            Dashboard
          </h1>
          <p className="font-condensed text-muted-foreground text-sm font-semibold tracking-[0.04em] uppercase">
            {format(now, "EEEE, MMM d")}
          </p>
        </header>

        <DueRail overdue={overdue} days={upcomingDays} />

        <TodayBoard
          blocks={todaysBlocks}
          routines={routines}
          tasksById={tasksById}
          isDoneToday={(task) => routineDoneToday(task, doneSet, now)}
          todayStr={todayStr}
        />

        <ExportRow
          fileRef={fileRef}
          onImported={() => queryClient.invalidateQueries()}
        />
      </div>
    </div>
  );
}

/* ── Due & overdue: the rail ──────────────────────────────────────────── */

function DueRail({
  overdue,
  days,
}: {
  overdue: Task[];
  days: {
    day: Date;
    dayStr: string;
    label: string;
    isToday: boolean;
    due: Task[];
  }[];
}) {
  const count = overdue.length + days.reduce((n, d) => n + d.due.length, 0);
  const stops = [
    ...(overdue.length > 0
      ? [
          {
            key: "overdue",
            label: "Overdue",
            tone: "overdue" as const,
            due: overdue,
            day: null,
          },
        ]
      : []),
    ...days.map((d) => ({
      key: d.dayStr,
      label: d.label,
      tone: d.isToday ? ("today" as const) : ("day" as const),
      due: d.due,
      day: d.day,
    })),
  ];

  return (
    <Board
      label="Due & overdue"
      title="Due & overdue"
      titleAs="h2"
      hint="what slipped, what's coming"
      plate={
        <Plate className={BAND_GLYPH}>
          <CalendarClockIcon className="size-4" />
        </Plate>
      }
      count={count}
    >
      {stops.length === 0 ? (
        <BoardEmpty>Nothing due this week.</BoardEmpty>
      ) : (
        <ol className="py-1">
          {stops.map((stop, i) => (
            <li
              key={stop.key}
              className="relative grid grid-cols-[3.5rem_minmax(0,1fr)]"
            >
              {/* Rail segment: red through what slipped, ink after. */}
              <span
                aria-hidden
                className={cn(
                  "absolute left-7 w-0.5 -translate-x-1/2",
                  stop.tone === "overdue" ? "bg-q1" : "bg-foreground/50",
                  i === 0 ? "top-5" : "top-0",
                  i === stops.length - 1 ? "h-5" : "bottom-0",
                )}
              />
              <div className="relative flex justify-center pt-2">
                <RailStop tone={stop.tone} day={stop.day} />
              </div>
              <div className="min-w-0 pt-2.5 pr-3 pb-3">
                <div className="flex items-baseline gap-2">
                  <h3
                    className={cn(
                      "font-condensed text-[15px] font-bold tracking-[0.04em] uppercase",
                      stop.tone === "overdue" && "text-q1",
                    )}
                  >
                    {stop.label}
                  </h3>
                  <span className="font-condensed text-muted-foreground text-sm font-semibold tabular-nums">
                    {stop.due.length}
                  </span>
                </div>
                <ul className="mt-1 divide-y">
                  {stop.due.map((task) => (
                    <DueRow
                      key={task.id}
                      task={task}
                      overdue={stop.tone === "overdue"}
                    />
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Board>
  );
}

function RailStop({
  tone,
  day,
}: {
  tone: "overdue" | "today" | "day";
  day: Date | null;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "font-condensed relative z-10 grid size-7 place-items-center rounded-[3px] text-[15px] leading-none font-bold tabular-nums",
        tone === "overdue" && "bg-q1 text-white",
        tone === "today" && "bg-band text-band-foreground",
        tone === "day" && "bg-card text-foreground ring-foreground/50 ring-1",
      )}
    >
      {tone === "overdue" ? (
        <TriangleAlertIcon className="size-4" />
      ) : (
        day && format(day, "d")
      )}
    </span>
  );
}

function DueRow({ task, overdue }: { task: Task; overdue: boolean }) {
  const openTask = useUIStore((s) => s.openTask);
  const q = quadrantById(task.quadrant);
  const late = overdue
    ? Math.round(
        (startOfDay(new Date()).getTime() -
          new Date(`${task.deadline}T00:00:00`).getTime()) /
          86_400_000,
      )
    : 0;

  return (
    <li>
      <button
        type="button"
        onClick={() => openTask(task.id)}
        className={cn(
          "focus-visible:ring-ring -mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-2.5 rounded-[3px] px-2 py-2 text-left transition-colors outline-none focus-visible:ring-2",
          overdue
            ? "border-q1/40 bg-q1/10 hover:bg-q1/15 my-1 border"
            : "hover:bg-muted/70",
        )}
      >
        {q ? (
          <Plate className={cn("size-5 text-[13px]", q.dot)}>{q.id}</Plate>
        ) : (
          <Plate className="text-muted-foreground ring-foreground/30 size-5 ring-1 ring-inset">
            <InboxIcon className="size-3" />
          </Plate>
        )}
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-[15px] leading-snug",
              TITLE_WEIGHT[task.quadrant],
            )}
          >
            {task.title}
          </span>
          {overdue && (
            <span className="font-condensed text-due-ink block text-[13px] font-semibold tabular-nums">
              Due {format(new Date(`${task.deadline}T00:00:00`), "MMM d")} ·{" "}
              {late}d late
            </span>
          )}
        </span>
        <span className="font-condensed text-muted-foreground w-14 shrink-0 text-[12px] font-semibold sm:w-16 sm:text-[13px]">
          {q ? q.label : "Inbox"}
        </span>
      </button>
    </li>
  );
}

/* ── Today at a glance ────────────────────────────────────────────────── */

function TodayBoard({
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
        <Plate className={BAND_GLYPH}>
          <ClockIcon className="size-4" />
        </Plate>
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
                <Plate className={cn("size-[18px] text-[12px]", q.dot)}>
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

/* ── Export & backup ──────────────────────────────────────────────────── */

function ExportRow({
  fileRef,
  onImported,
}: {
  fileRef: React.RefObject<HTMLInputElement | null>;
  onImported: () => Promise<void>;
}) {
  async function onExport(kind: "json" | "md" | "ics") {
    try {
      const stamp = format(new Date(), "yyyy-MM-dd");
      if (kind === "json") {
        download(await exportJson(), `eisenhower-note-${stamp}.json`);
      } else if (kind === "md") {
        download(await exportMarkdown(), `eisenhower-note-${stamp}.md`);
      } else {
        download(await exportIcs(), `eisenhower-note-${stamp}.ics`);
      }
      toast.success("Export downloaded.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed.");
    }
  }

  async function onImport(file: File) {
    try {
      await importJson(await file.text());
      await onImported();
      toast.success("Import complete — your data was restored.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed.");
    }
  }

  const button = "min-h-9 max-sm:min-h-11";
  return (
    <section
      aria-labelledby="export-heading"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4 lg:col-span-2"
    >
      <h2
        id="export-heading"
        className="font-condensed text-muted-foreground text-[13px] font-bold tracking-[0.04em] uppercase"
      >
        Export & backup
      </h2>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          className={button}
          onClick={() => onExport("json")}
        >
          <FileJsonIcon data-icon="inline-start" />
          JSON
        </Button>
        <Button
          variant="outline"
          size="sm"
          className={button}
          onClick={() => onExport("md")}
        >
          <FileTextIcon data-icon="inline-start" />
          Markdown
        </Button>
        <Button
          variant="outline"
          size="sm"
          className={button}
          onClick={() => onExport("ics")}
        >
          <DownloadIcon data-icon="inline-start" />
          Calendar (.ics)
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={button}
          onClick={() => fileRef.current?.click()}
        >
          <UploadIcon data-icon="inline-start" />
          Import JSON
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          aria-label="Import JSON export"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onImport(file);
            e.target.value = "";
          }}
        />
      </div>
      <p className="text-muted-foreground w-full text-xs sm:ml-auto sm:w-auto">
        JSON is full-fidelity and re-importable. ICS covers this week + the next
        4 (recurring blocks as repeating events).
      </p>
    </section>
  );
}

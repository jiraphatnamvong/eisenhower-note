"use client";

import { useQueryClient } from "@tanstack/react-query";
import { addDays, format, isToday, startOfDay, startOfWeek } from "date-fns";
import { useMemo, useRef } from "react";

import { expandBlocks } from "@/lib/calendar";
import { useBlocks } from "@/lib/hooks/use-blocks";
import { useCompletions } from "@/lib/hooks/use-completions";
import { useTasks } from "@/lib/hooks/use-tasks";
import { useTasksRealtime } from "@/lib/hooks/use-tasks-realtime";
import { completionSet, isRoutine, routineDoneToday } from "@/lib/routines";

import { DeadlineRail } from "./deadline-rail";
import { TodayBoard } from "./today-board";
import { ExportRow } from "./export-row";

/** Dashboard (/dashboard) — the end-of-day check: a deadline rail from what
 *  slipped to the week ahead, today's timeboxes and routines beside it. */
export function DashboardScreen() {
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

        <DeadlineRail overdue={overdue} days={upcomingDays} />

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

/* ── Today at a glance ────────────────────────────────────────────────── */

/* ── Export & backup ──────────────────────────────────────────────────── */

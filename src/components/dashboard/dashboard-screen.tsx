"use client";

import { addDays, format, isToday, startOfDay, startOfWeek } from "date-fns";
import { useMemo } from "react";

import { expandBlocks } from "@/lib/calendar";
import { useBlocks } from "@/lib/hooks/use-blocks";
import { useTasks } from "@/lib/hooks/use-tasks";
import { isRoutine } from "@/lib/routines";
import { LoadingStatus } from "@/components/board/skeleton";

import { DeadlineRail } from "./deadline-rail";
import { ExportRow } from "./export-row";
import { TodayBoard } from "./today-board";

/** Dashboard (/dashboard) — the end-of-day check: a deadline rail from what
 *  slipped to the week ahead, today's timeboxes and routines beside it. */
export function DashboardScreen() {
  const now = new Date();
  const todayStr = format(now, "yyyy-MM-dd");
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const dayStart = startOfDay(now);
  const dayEnd = addDays(dayStart, 1);

  const tasksQuery = useTasks();
  const blocksQuery = useBlocks(weekStart);
  const tasks = tasksQuery.data;
  const blocks = blocksQuery.data;
  // Until both land, the boards hold placeholders instead of "Nothing due".
  const loading = tasksQuery.isPending || blocksQuery.isPending;

  const tasksById = useMemo(
    () => new Map((tasks ?? []).map((t) => [t.id, t])),
    [tasks],
  );

  // Due & overdue: what slipped, then the next 7 days with deadlines.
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

  // Today at a glance: today's timeboxes and routines.
  const todaysBlocks = expandBlocks(blocks ?? [], dayStart, dayEnd)
    .filter((b) => isToday(b.occurrenceStart))
    .sort((a, b) => a.occurrenceStart.getTime() - b.occurrenceStart.getTime());
  const routines = openTasks.filter(isRoutine);

  return (
    <div className="relative min-h-0 flex-1 overflow-y-auto">
      <LoadingStatus loading={loading}>Loading dashboard…</LoadingStatus>
      <div className="mx-auto grid w-full max-w-[80rem] gap-3 p-3 sm:gap-4 sm:p-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
        <header className="flex flex-wrap items-baseline gap-x-3 lg:col-span-2">
          <h1 className="font-condensed text-2xl font-bold tracking-[0.01em]">
            Dashboard
          </h1>
          <p className="caps text-muted-foreground text-sm font-semibold">
            {format(now, "EEEE, MMM d")}
          </p>
        </header>

        <DeadlineRail overdue={overdue} days={upcomingDays} loading={loading} />

        <TodayBoard
          blocks={todaysBlocks}
          routines={routines}
          tasksById={tasksById}
          loading={loading}
        />

        <ExportRow />
      </div>
    </div>
  );
}

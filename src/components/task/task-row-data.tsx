"use client";

import { addDays, startOfWeek } from "date-fns";
import { createContext, useContext, useMemo } from "react";

import { scheduledLabels, type ScheduledSlot } from "@/lib/calendar";
import { useUpcomingBlocks } from "@/lib/hooks/use-blocks";
import { useNowMinute } from "@/lib/hooks/use-now-minute";
import { useCompletions } from "@/lib/hooks/use-completions";
import { completionSet } from "@/lib/routines";

interface TaskRowData {
  /** TIME plate per task id: its next slot ("Tue 9:00", "Oct 6 9:00"), or
   *  a missed one-off from earlier this week. */
  scheduled: Map<string, ScheduledSlot>;
  /** `${taskId}:${yyyy-MM-dd}` keys of routine check-offs this week. */
  completions: Set<string>;
}

const TaskRowDataContext = createContext<TaskRowData | null>(null);

/**
 * Loads upcoming blocks (from this Monday on) and this week's routine
 * check-offs once for every TaskRow below it. Anchored to the real current
 * week, not the week the calendar page happens to be viewing, so paging the
 * calendar never rewrites rows.
 */
export function TaskRowDataProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekKey = weekStart.getTime();
  const { data: blocks } = useUpcomingBlocks(weekStart);
  const { data: completions } = useCompletions(
    weekStart,
    addDays(weekStart, 7),
  );
  // Ticks each minute, so a slot turns MISSED the minute it ends. Null
  // during the server render, where "now" is taken at render time.
  const nowMinute = useNowMinute()?.getTime() ?? null;
  const value = useMemo(
    () => ({
      scheduled: scheduledLabels(
        blocks ?? [],
        new Date(weekKey),
        nowMinute === null ? new Date() : new Date(nowMinute),
      ),
      completions: completionSet(completions ?? []),
    }),
    [blocks, completions, weekKey, nowMinute],
  );
  return (
    <TaskRowDataContext.Provider value={value}>
      {children}
    </TaskRowDataContext.Provider>
  );
}

export function useTaskRowData(): TaskRowData {
  const data = useContext(TaskRowDataContext);
  if (!data) {
    throw new Error("TaskRow must be rendered inside <TaskRowDataProvider>.");
  }
  return data;
}

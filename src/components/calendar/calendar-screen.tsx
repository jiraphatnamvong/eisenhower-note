"use client";

import {
  addDays,
  addMonths,
  addWeeks,
  endOfWeek,
  format,
  getWeek,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { expandBlocks } from "@/lib/calendar";
import { useBlocks } from "@/lib/hooks/use-blocks";
import { useCompletions } from "@/lib/hooks/use-completions";
import { useTasks } from "@/lib/hooks/use-tasks";
import { completionSet } from "@/lib/routines";
import { useUIStore, type CalendarView } from "@/lib/store/ui";
import { LoadingStatus } from "@/components/board/skeleton";

import { MonthGrid } from "./month-grid";
import { NowBand } from "./now-band";
import { Timetable } from "./timetable";
import { WeekStrip } from "./week-strip";

export function CalendarScreen() {
  const view = useUIStore((s) => s.calendarView);
  const setView = useUIStore((s) => s.setCalendarView);
  const anchorMs = useUIStore((s) => s.calendarAnchorMs);
  const setAnchor = useUIStore((s) => s.setCalendarAnchor);

  // Phones can't fit a readable 7-column week: default to Day there until
  // the user picks a view themselves.
  useEffect(() => {
    const { calendarViewTouched } = useUIStore.getState();
    if (
      !calendarViewTouched &&
      window.matchMedia("(max-width: 1023px)").matches
    ) {
      setView("day");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount only
  }, []);

  const anchor = new Date(anchorMs);
  const weekStart = startOfWeek(anchor, { weekStartsOn: 1 });

  // Month view covers the whole six-week grid (same start as MonthGrid);
  // recurring blocks are always returned.
  const rangeStart =
    view === "month"
      ? startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 })
      : weekStart;

  const blocksQuery = useBlocks(rangeStart, view === "month" ? 42 : 7);
  const tasksQuery = useTasks();
  const blocks = blocksQuery.data;
  const tasks = tasksQuery.data;

  const rangeEnd =
    view === "month" ? addDays(rangeStart, 42) : addDays(weekStart, 7);
  const completionsQuery = useCompletions(rangeStart, rangeEnd);
  const completions = completionsQuery.data;
  // A range not fetched yet shows placeholders, not "No timeboxes"; routine
  // blocks also wait for their check-offs so they don't flip to done.
  const loading =
    blocksQuery.isPending || tasksQuery.isPending || completionsQuery.isPending;

  const tasksById = new Map((tasks ?? []).map((t) => [t.id, t]));
  const expanded = expandBlocks(blocks ?? [], rangeStart, rangeEnd);
  const deadlineTasks = (tasks ?? []).filter(
    (t) =>
      t.deadline !== null &&
      (t.status === "open" || t.status === "in_progress"),
  );

  function shift(direction: 1 | -1) {
    const fn =
      view === "day" ? addDays : view === "week" ? addWeeks : addMonths;
    setAnchor(fn(anchor, direction).getTime());
  }

  // Day and Week both focus the anchor day (Week opens it as the timetable),
  // so "Today" stays useful until today itself is in focus.
  const atCurrentPeriod =
    view === "month" ? isSameMonth(anchor, new Date()) : isToday(anchor);

  const title =
    view === "day"
      ? format(anchor, "EEEE, MMM d, yyyy")
      : view === "week"
        ? `Week ${getWeek(anchor, { weekStartsOn: 1 })} · ${format(weekStart, "MMM d")}–${format(endOfWeek(anchor, { weekStartsOn: 1 }), "MMM d, yyyy")}`
        : format(anchor, "MMMM yyyy");

  // Week: seven day boards, and the chosen day (the anchor) opens below as
  // the timetable. Day: the timetable alone.
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <LoadingStatus loading={loading}>Loading calendar…</LoadingStatus>
      <div className="bg-card flex shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2.5 sm:px-4">
        <h2 className="font-condensed mr-2 text-lg font-bold tracking-[0.02em]">
          {title}
        </h2>
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            className="max-sm:size-11"
            aria-label="Previous"
            onClick={() => shift(-1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="min-h-8 px-3 max-sm:min-h-11"
            disabled={atCurrentPeriod}
            onClick={() => setAnchor(Date.now())}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            className="max-sm:size-11"
            aria-label="Next"
            onClick={() => shift(1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
        <div className="flex-1" />
        {/* Segmented switcher (no tab panels → ToggleGroup, not Tabs) */}
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={0}
          value={view}
          onValueChange={(v) => v && setView(v as CalendarView)}
        >
          <ToggleGroupItem
            value="day"
            aria-label="Day view"
            className="min-h-8 px-3 max-sm:min-h-11"
          >
            Day
          </ToggleGroupItem>
          <ToggleGroupItem
            value="week"
            aria-label="Week view"
            className="min-h-8 px-3 max-sm:min-h-11"
          >
            Week
          </ToggleGroupItem>
          <ToggleGroupItem
            value="month"
            aria-label="Month view"
            className="min-h-8 px-3 max-sm:min-h-11"
          >
            Month
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {view === "month" ? (
        <MonthGrid
          anchor={anchor}
          blocks={expanded}
          deadlineTasks={deadlineTasks}
          tasksById={tasksById}
        />
      ) : (
        <>
          {view === "week" && (
            <WeekStrip
              days={weekDays}
              focus={anchor}
              blocks={expanded}
              deadlineTasks={deadlineTasks}
              tasksById={tasksById}
              loading={loading}
              onSelect={(day) => setAnchor(day.getTime())}
            />
          )}
          <NowBand
            day={anchor}
            blocks={expanded}
            deadlineTasks={deadlineTasks}
            tasksById={tasksById}
            loading={loading}
          />
          <Timetable
            day={anchor}
            blocks={expanded}
            deadlineTasks={deadlineTasks}
            tasksById={tasksById}
            completions={completionSet(completions ?? [])}
            loading={loading}
          />
        </>
      )}
    </div>
  );
}

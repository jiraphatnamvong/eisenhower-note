"use client";

import {
  addDays,
  addMonths,
  addWeeks,
  endOfWeek,
  format,
  getWeek,
  isSameMonth,
  isSameWeek,
  isToday,
  startOfWeek,
} from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { expandBlocks } from "@/lib/calendar";
import { useBlocks, useMoveBlock } from "@/lib/hooks/use-blocks";
import { useCompletions } from "@/lib/hooks/use-completions";
import { useTasks } from "@/lib/hooks/use-tasks";
import { completionSet } from "@/lib/routines";
import { useUIStore, type CalendarView } from "@/lib/store/ui";

import { MonthGrid } from "./month-grid";
import { WeekGrid } from "./week-grid";

export function CalendarPane() {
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

  // Month view can spill outside the anchor week; fetch that range too by
  // querying the grid's first week (recurring blocks are always returned).
  const rangeStart =
    view === "month"
      ? startOfWeek(addDays(anchor, -35), { weekStartsOn: 1 })
      : weekStart;

  const { data: blocks } = useBlocks(rangeStart);
  const { data: tasks } = useTasks();
  const moveBlock = useMoveBlock();

  const rangeEnd =
    view === "month" ? addDays(rangeStart, 42) : addDays(weekStart, 7);
  const { data: completions } = useCompletions(rangeStart, rangeEnd);

  const tasksById = new Map((tasks ?? []).map((t) => [t.id, t]));
  // D11/D12: tasksById enables series termination at the done/archive moment.
  const expanded = expandBlocks(blocks ?? [], rangeStart, rangeEnd, tasksById);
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

  const atCurrentPeriod =
    view === "day"
      ? isToday(anchor)
      : view === "week"
        ? isSameWeek(anchor, new Date(), { weekStartsOn: 1 })
        : isSameMonth(anchor, new Date());

  const title =
    view === "day"
      ? format(anchor, "EEEE, MMM d, yyyy")
      : view === "week"
        ? `Week ${getWeek(anchor, { weekStartsOn: 1 })} · ${format(weekStart, "MMM d")}–${format(endOfWeek(anchor, { weekStartsOn: 1 }), "MMM d, yyyy")}`
        : format(anchor, "MMMM yyyy");

  const days =
    view === "day"
      ? [anchor]
      : Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2.5">
        <h2 className="text-sm font-semibold">{title}</h2>
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous"
            onClick={() => shift(-1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="min-h-8"
            disabled={atCurrentPeriod}
            onClick={() => setAnchor(Date.now())}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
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
            className="min-h-8 px-3"
          >
            Day
          </ToggleGroupItem>
          <ToggleGroupItem
            value="week"
            aria-label="Week view"
            className="min-h-8 px-3"
          >
            Week
          </ToggleGroupItem>
          <ToggleGroupItem
            value="month"
            aria-label="Month view"
            className="min-h-8 px-3"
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
        <WeekGrid
          days={days}
          blocks={expanded}
          deadlineTasks={deadlineTasks}
          tasksById={tasksById}
          completions={completionSet(completions ?? [])}
          onResizeBlock={(id, start, end) =>
            moveBlock.mutate({ id, start, end })
          }
        />
      )}
    </div>
  );
}

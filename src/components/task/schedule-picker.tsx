"use client";

import { format } from "date-fns";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { defaultScheduleSlot } from "@/lib/calendar";
import type { Recurrence } from "@/lib/data";
import { useScheduleTask } from "@/lib/hooks/use-blocks";
import { useTasks } from "@/lib/hooks/use-tasks";
import { useUIStore } from "@/lib/store/ui";

/** Timeboxing picker — set start and end times directly on a task. */
export function SchedulePicker() {
  const taskId = useUIStore((s) => s.schedulePickerTaskId);
  const closeSchedulePicker = useUIStore((s) => s.closeSchedulePicker);
  const { data: tasks } = useTasks();
  const task = tasks?.find((t) => t.id === taskId);
  // Keep the last task's form while the panel slides away.
  const [lastTask, setLastTask] = useState(task);
  if (task && task !== lastTask) setLastTask(task);
  const shown = task ?? lastTask;

  return (
    <Sheet
      open={Boolean(task)}
      onOpenChange={(open) => {
        if (!open) closeSchedulePicker();
      }}
    >
      {/* Phones: a bottom sheet as tall as its four fields. From sm: the
          same right-hand panel as the task editor. */}
      <SheetContent side="adaptive">
        {shown && (
          <PickerForm
            key={shown.id}
            taskId={shown.id}
            title={shown.title}
            estMinutes={shown.est_minutes}
            // A routine pre-selects its own cadence; still overridable.
            defaultRecurrence={shown.repeats}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function PickerForm({
  taskId,
  title,
  estMinutes,
  defaultRecurrence,
}: {
  taskId: string;
  title: string;
  estMinutes: number | null;
  defaultRecurrence: Recurrence;
}) {
  const closeSchedulePicker = useUIStore((s) => s.closeSchedulePicker);
  const scheduleTask = useScheduleTask();

  // Computed once, when the picker opens.
  const [suggested] = useState(() =>
    defaultScheduleSlot(new Date(), estMinutes),
  );
  const [date, setDate] = useState(format(suggested.start, "yyyy-MM-dd"));
  const [time, setTime] = useState(format(suggested.start, "HH:mm"));
  const [endTime, setEndTime] = useState(format(suggested.end, "HH:mm"));
  const [recurrence, setRecurrence] = useState<Recurrence>(defaultRecurrence);

  const start = new Date(`${date}T${time}:00`);
  const end = new Date(`${date}T${endTime}:00`);
  const durationMin = Math.round((end.getTime() - start.getTime()) / 60_000);
  const timesValid =
    !Number.isNaN(start.getTime()) &&
    !Number.isNaN(end.getTime()) &&
    durationMin > 0;

  function save() {
    if (!timesValid) return;
    scheduleTask.mutate(
      { taskId, start, durationMin, recurrence },
      // Stay on this page: the task's time cell now shows the slot as a
      // plate, and the Calendar keeps the day the user left it on.
      { onSuccess: closeSchedulePicker },
    );
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>Schedule</SheetTitle>
      </SheetHeader>
      {/* The task being timed, in full, on a muted lede strip under the
          band (like the entrance board's lede). */}
      <SheetDescription className="bg-muted/70 text-foreground -mt-4 line-clamp-2 border-b px-4 py-2.5 text-[13px] font-medium">
        {title}
      </SheetDescription>
      <div className="space-y-4 overflow-y-auto overscroll-contain px-4">
        <div className="space-y-1.5">
          <Label htmlFor="schedule-date">Date</Label>
          <Input
            id="schedule-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="schedule-time">Start</Label>
            <Input
              id="schedule-time"
              type="time"
              step={1800}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="schedule-end">End</Label>
            <Input
              id="schedule-end"
              type="time"
              step={1800}
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="min-h-11"
            />
          </div>
        </div>
        {!timesValid && (
          <p role="alert" className="text-destructive text-xs">
            End time must be after the start time.
          </p>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="schedule-recurrence">Repeats</Label>
          <Select
            value={recurrence}
            onValueChange={(v) => setRecurrence(v as Recurrence)}
          >
            <SelectTrigger id="schedule-recurrence" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Does not repeat</SelectItem>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {scheduleTask.isError && (
          <p role="alert" className="text-destructive text-xs">
            {scheduleTask.error.message}
          </p>
        )}
      </div>
      <SheetFooter className="flex-row gap-2">
        <Button
          variant="outline"
          onClick={closeSchedulePicker}
          className="min-h-11 flex-1"
        >
          Cancel
        </Button>
        <Button
          // Saving commits a time: the signal yellow's one job.
          variant="signal"
          onClick={save}
          disabled={scheduleTask.isPending || !timesValid}
          className="min-h-11 flex-1"
        >
          Save
        </Button>
      </SheetFooter>
    </>
  );
}

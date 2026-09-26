"use client";

import { format } from "date-fns";
import { useRouter } from "next/navigation";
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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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

  return (
    <Sheet
      open={Boolean(task)}
      onOpenChange={(open) => {
        if (!open) closeSchedulePicker();
      }}
    >
      <SheetContent side="bottom" className="rounded-t-2xl">
        {task && (
          <PickerForm
            key={task.id}
            taskId={task.id}
            title={task.title}
            estMinutes={task.est_minutes}
            // A routine pre-selects its own cadence (D12); still overridable.
            defaultRecurrence={task.type === "routine" ? task.repeats : "none"}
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
  const setCalendarAnchor = useUIStore((s) => s.setCalendarAnchor);
  const router = useRouter();
  const scheduleTask = useScheduleTask();

  const now = new Date();
  const nextHalfHour = new Date(
    Math.ceil(now.getTime() / (30 * 60_000)) * (30 * 60_000),
  );
  const defaultEnd = new Date(
    nextHalfHour.getTime() + (estMinutes ?? 60) * 60_000,
  );

  const [date, setDate] = useState(format(nextHalfHour, "yyyy-MM-dd"));
  const [time, setTime] = useState(format(nextHalfHour, "HH:mm"));
  const [endTime, setEndTime] = useState(format(defaultEnd, "HH:mm"));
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
      {
        onSuccess: () => {
          closeSchedulePicker();
          // Show the new block: focus the calendar on the scheduled day.
          setCalendarAnchor(start.getTime());
          router.push("/calendar");
        },
      },
    );
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle className="truncate">Schedule “{title}”</SheetTitle>
      </SheetHeader>
      <div className="space-y-4 px-4">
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
          onClick={save}
          disabled={scheduleTask.isPending || !timesValid}
          // Saving commits a time: the signal yellow's one job.
          className="bg-signal text-signal-foreground hover:bg-signal/90 min-h-11 flex-1"
        >
          Save
        </Button>
      </SheetFooter>
    </>
  );
}

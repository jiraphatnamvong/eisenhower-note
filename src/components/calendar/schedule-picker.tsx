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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { DEFAULT_DURATION_MIN } from "@/lib/calendar";
import type { Recurrence } from "@/lib/data";
import { useScheduleTask } from "@/lib/hooks/use-blocks";
import { useTasks } from "@/lib/hooks/use-tasks";
import { useUIStore } from "@/lib/store/ui";

const DURATIONS = [
  { value: "30", label: "30m" },
  { value: "60", label: "1h" },
  { value: "120", label: "2h" },
  { value: "180", label: "3h" },
];

/** Mobile timeboxing picker (FR-B4) — same scheduleTask() path as drag. */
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
  const setMobileTab = useUIStore((s) => s.setMobileTab);
  const scheduleTask = useScheduleTask();

  const now = new Date();
  const nextHalfHour = new Date(
    Math.ceil(now.getTime() / (30 * 60_000)) * (30 * 60_000),
  );

  const [date, setDate] = useState(format(nextHalfHour, "yyyy-MM-dd"));
  const [time, setTime] = useState(format(nextHalfHour, "HH:mm"));
  const [duration, setDuration] = useState(
    String(
      estMinutes && DURATIONS.some((d) => d.value === String(estMinutes))
        ? estMinutes
        : DEFAULT_DURATION_MIN,
    ),
  );
  const [recurrence, setRecurrence] = useState<Recurrence>(defaultRecurrence);

  function save() {
    const start = new Date(`${date}T${time}:00`);
    if (Number.isNaN(start.getTime())) return;
    scheduleTask.mutate(
      {
        taskId,
        start,
        durationMin: Number(duration),
        recurrence,
      },
      {
        onSuccess: () => {
          closeSchedulePicker();
          setMobileTab("calendar"); // show the new block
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
            <Label htmlFor="schedule-duration">Duration</Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger id="schedule-duration" className="min-h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DURATIONS.map((d) => (
                  <SelectItem key={d.value} value={d.value}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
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
          disabled={scheduleTask.isPending}
          className="min-h-11 flex-1"
        >
          Save
        </Button>
      </SheetFooter>
    </>
  );
}

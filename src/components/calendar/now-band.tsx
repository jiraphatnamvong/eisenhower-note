"use client";

import { format, isBefore, isSameDay, isToday, startOfDay } from "date-fns";
import { useSyncExternalStore } from "react";

import type { Task } from "@/lib/data";
import { blockDisplayState, type ExpandedBlock } from "@/lib/calendar";

import { formatMinutes } from "./week-strip";

// Re-render every 15s so NOW and the countdown stay minute-accurate; the
// server renders no clock so hydration never disagrees with the client.
function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 15_000);
  return () => window.clearInterval(id);
}
const minuteStamp = () => Math.floor(Date.now() / 60_000);

export function useNowMinute(): Date | null {
  const stamp = useSyncExternalStore(subscribe, minuteStamp, () => null);
  return stamp === null ? null : new Date(stamp * 60_000);
}

/**
 * The navy band above the timetable. For today it reads like a departure
 * board — NOW, the running or next timebox, deadlines due; for another day
 * it summarises what that day holds.
 */
export function NowBand({
  day,
  blocks,
  deadlineTasks,
  tasksById,
}: {
  day: Date;
  blocks: ExpandedBlock[];
  deadlineTasks: Task[];
  tasksById: Map<string, Task>;
}) {
  const now = useNowMinute();
  const dayBlocks = blocks
    .filter((b) => isSameDay(b.occurrenceStart, day))
    .filter(
      (b) => blockDisplayState(tasksById.get(b.task_id), false) === "active",
    )
    .sort((a, b) => a.occurrenceStart.getTime() - b.occurrenceStart.getTime());
  const due = deadlineTasks.filter(
    (t) => t.deadline && isSameDay(new Date(`${t.deadline}T00:00:00`), day),
  );
  const overdue = deadlineTasks.filter((t) =>
    isBefore(new Date(`${t.deadline}T00:00:00`), startOfDay(new Date())),
  );
  const committed = dayBlocks.reduce(
    (sum, b) =>
      sum + (b.occurrenceEnd.getTime() - b.occurrenceStart.getTime()) / 60_000,
    0,
  );

  const today = isToday(day);
  const running =
    today && now
      ? dayBlocks.find((b) => b.occurrenceStart <= now && b.occurrenceEnd > now)
      : undefined;
  const next =
    today && now ? dayBlocks.find((b) => b.occurrenceStart > now) : undefined;

  return (
    <div className="bg-band text-band-foreground flex min-h-11 shrink-0 flex-wrap items-center gap-x-5 gap-y-1 px-3 py-2 sm:px-4">
      {today ? (
        <>
          <Field label="Now">
            <span className="font-condensed text-lg font-semibold tabular-nums">
              {now ? format(now, "HH:mm") : "--:--"}
            </span>
          </Field>
          {running ? (
            <Field label="On now">
              <Departure
                block={running}
                title={tasksById.get(running.task_id)?.title}
                note={`until ${format(running.occurrenceEnd, "HH:mm")}`}
              />
            </Field>
          ) : null}
          <Field label="Next">
            {next ? (
              <Departure
                block={next}
                title={tasksById.get(next.task_id)?.title}
                note={
                  now
                    ? `in ${formatMinutes(minutesBetween(now, next.occurrenceStart))}`
                    : ""
                }
              />
            ) : (
              <span className="text-band-muted text-sm">
                No more timeboxes today
              </span>
            )}
          </Field>
        </>
      ) : (
        <Field label={format(day, "EEE d MMM")}>
          <span className="text-sm">
            {dayBlocks.length === 0
              ? "No timeboxes"
              : `${dayBlocks.length} ${dayBlocks.length === 1 ? "timebox" : "timeboxes"} · ${formatMinutes(committed)} committed`}
          </span>
        </Field>
      )}

      <span className="font-condensed ml-auto flex items-center gap-4 text-[13px] font-semibold tracking-[0.04em] uppercase">
        <span>
          <span className="tabular-nums">{due.length}</span> due{" "}
          {today ? "today" : "this day"}
        </span>
        {today && overdue.length > 0 && (
          <span className="text-band-foreground bg-q1 rounded-[2px] px-1.5 py-0.5">
            <span className="tabular-nums">{overdue.length}</span> overdue
          </span>
        )}
      </span>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="font-condensed text-band-muted text-[11px] font-semibold tracking-[0.04em] uppercase">
        {label}
      </span>
      {children}
    </span>
  );
}

function Departure({
  block,
  title,
  note,
}: {
  block: ExpandedBlock;
  title: string | undefined;
  note: string;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-sm">
      <span className="bg-signal text-signal-foreground font-condensed shrink-0 rounded-[2px] px-1.5 text-[15px] leading-6 font-bold tabular-nums">
        {format(block.occurrenceStart, "HH:mm")}
      </span>
      <span className="truncate font-semibold">{title ?? "Task"}</span>
      {note && <span className="text-band-muted shrink-0">{note}</span>}
    </span>
  );
}

function minutesBetween(a: Date, b: Date) {
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 60_000));
}

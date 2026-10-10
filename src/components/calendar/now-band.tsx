"use client";

import { format, isToday } from "date-fns";

import type { Task } from "@/lib/data";
import { formatDuration } from "@/lib/format";
import { useNowMinute } from "@/lib/hooks/use-now-minute";
import {
  blockDisplayState,
  blockMinutes,
  blocksOn,
  type ExpandedBlock,
  isDueOn,
  isOverdue,
} from "@/lib/calendar";
import { SkeletonBar } from "@/components/board/skeleton";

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
  loading = false,
}: {
  day: Date;
  blocks: ExpandedBlock[];
  deadlineTasks: Task[];
  tasksById: Map<string, Task>;
  loading?: boolean;
}) {
  const now = useNowMinute();
  const dayBlocks = blocksOn(blocks, day)
    .filter(
      (b) => blockDisplayState(tasksById.get(b.task_id), false) === "active",
    )
    .sort((a, b) => a.occurrenceStart.getTime() - b.occurrenceStart.getTime());
  const due = deadlineTasks.filter((t) => isDueOn(t, day));
  const overdue = deadlineTasks.filter((t) => isOverdue(t));
  const committed = dayBlocks.reduce((sum, b) => sum + blockMinutes(b), 0);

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
            {loading ? (
              <BandBarSkeleton />
            ) : next ? (
              <Departure
                block={next}
                title={tasksById.get(next.task_id)?.title}
                note={
                  now
                    ? `in ${formatDuration(minutesBetween(now, next.occurrenceStart))}`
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
          {loading ? (
            <BandBarSkeleton />
          ) : (
            <span className="text-sm">
              {dayBlocks.length === 0
                ? "No timeboxes"
                : `${dayBlocks.length} ${dayBlocks.length === 1 ? "timebox" : "timeboxes"} · ${formatDuration(committed)} committed`}
            </span>
          )}
        </Field>
      )}

      <span className="caps ml-auto flex items-center gap-4 text-[13px] font-semibold">
        {loading ? (
          <SkeletonBar onBand className="h-3 w-20" />
        ) : (
          <span>
            <span className="tabular-nums">{due.length}</span> due{" "}
            {today ? "today" : "this day"}
          </span>
        )}
        {!loading && today && overdue.length > 0 && (
          <span className="text-band-foreground bg-q1 rounded-[2px] px-1.5 py-0.5">
            <span className="tabular-nums">{overdue.length}</span> overdue
          </span>
        )}
      </span>
    </div>
  );
}

/** The departure line before the day's blocks have loaded. */
function BandBarSkeleton() {
  return (
    <span className="flex items-center gap-2">
      <SkeletonBar onBand className="h-6 w-12" />
      <SkeletonBar onBand className="h-3 w-28" />
    </span>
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
      <span className="caps text-band-muted text-[11px] font-semibold">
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

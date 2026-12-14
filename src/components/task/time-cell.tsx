"use client";

import { cn } from "@/lib/utils";

/** The signature control: a yellow slot plate once the task has a time,
 *  an empty --:-- until then. Either way, it opens the schedule picker. */
export function TimeCell({
  title,
  scheduled,
  onClick,
}: {
  title: string;
  scheduled: string | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      // The visible time stays in the name (WCAG 2.5.3, label in name).
      aria-label={
        scheduled
          ? `Schedule "${title}", ${plateText(scheduled)}`
          : `Schedule "${title}"`
      }
      title={scheduled ? `Scheduled ${scheduled}` : "Give it a time"}
      onClick={onClick}
      className="group/time focus-visible:ring-ring flex w-[4.25rem] shrink-0 items-center outline-none focus-visible:ring-2 focus-visible:ring-inset"
    >
      <TimeCellFace scheduled={scheduled} />
    </button>
  );
}

export function TimeCellFace({
  scheduled,
  className,
}: {
  scheduled: string | null;
  className?: string;
}) {
  if (!scheduled) {
    return (
      <span
        className={cn(
          "border-input text-muted-foreground group-hover/time:border-foreground/50 group-hover/time:text-foreground font-condensed flex h-9 w-[4.25rem] items-center justify-center rounded-[3px] border border-dashed text-[15px] font-semibold tabular-nums transition-colors",
          className,
        )}
      >
        --:--
      </span>
    );
  }
  const { day, time } = splitScheduled(scheduled);
  return (
    <span className="bg-signal text-signal-foreground flex h-9 w-[4.25rem] flex-col items-center justify-center rounded-[3px] leading-none group-hover/time:brightness-105">
      <span className="caps text-[10px] font-bold">{day}</span>
      {/* Keeps the text "Tue 09:00" for search and assistive tech. */}{" "}
      <span className="font-condensed mt-0.5 text-[16px] font-bold tabular-nums">
        {time}
      </span>
    </span>
  );
}

/** "Tue 9:00" / "Oct 6 9:00" → the day, and a zero-padded 24h time. */
function splitScheduled(scheduled: string) {
  const split = scheduled.lastIndexOf(" ");
  return {
    day: scheduled.slice(0, split),
    time: scheduled.slice(split + 1).padStart(5, "0"),
  };
}

/** What the plate shows, as text: "Tue 09:00". */
function plateText(scheduled: string) {
  const { day, time } = splitScheduled(scheduled);
  return `${day} ${time}`;
}

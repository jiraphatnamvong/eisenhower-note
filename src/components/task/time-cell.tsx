"use client";

import type { ScheduledSlot } from "@/lib/calendar";
import { cn } from "@/lib/utils";

/** The signature control: a yellow slot plate once the task has a time,
 *  an empty --:-- until then, and a muted MISSED plate once a one-off slot
 *  has ended with the task still open. Every state opens the schedule
 *  picker. */
export function TimeCell({
  title,
  scheduled,
  onClick,
}: {
  title: string;
  scheduled: ScheduledSlot | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      // The visible time stays in the name (WCAG 2.5.3, label in name).
      aria-label={
        !scheduled
          ? `Schedule "${title}"`
          : scheduled.missed
            ? `Schedule "${title}", ${missedText(scheduled.label)}`
            : `Schedule "${title}", ${plateText(scheduled.label)}`
      }
      title={
        !scheduled
          ? "Give it a time"
          : scheduled.missed
            ? `Missed ${scheduled.label}: give it a new time`
            : `Scheduled ${scheduled.label}`
      }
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
  scheduled: ScheduledSlot | null;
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
  const { day, time } = splitScheduled(scheduled.label);
  if (scheduled.missed) {
    // The visible text is "Missed 10:00"; the day lives in the button's
    // name ("missed 10:00 on Sun") and its tooltip.
    // Not yellow (that means committed time) and not red (that means a
    // deadline): a muted plate that says MISSED, with the time struck out.
    return (
      <span
        className={cn(
          "bg-muted text-muted-foreground border-foreground/20 group-hover/time:border-foreground/50 group-hover/time:text-foreground flex h-9 w-[4.25rem] flex-col items-center justify-center rounded-[3px] border leading-none transition-colors",
          className,
        )}
      >
        <span className="caps text-[10px] font-bold">Missed</span>{" "}
        <span className="font-condensed decoration-foreground/40 mt-0.5 text-[16px] font-bold tabular-nums line-through decoration-[1.5px]">
          {time}
        </span>
      </span>
    );
  }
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

/** A missed plate as text: "missed 10:00 on Tue". The visible words come
 *  first, in order (WCAG 2.5.3, label in name). */
function missedText(scheduled: string) {
  const { day, time } = splitScheduled(scheduled);
  return `missed ${time} on ${day}`;
}

/** What the plate shows, as text: "Tue 09:00". */
function plateText(scheduled: string) {
  const { day, time } = splitScheduled(scheduled);
  return `${day} ${time}`;
}

"use client";

import { format } from "date-fns";
import { CalendarClockIcon } from "lucide-react";
import { useState } from "react";

import { Board } from "@/components/board/board";
import { OutlinedPlate, QuadrantPlate } from "@/components/board/plate";
import { TimeCellFace } from "@/components/task/time-cell";
import { useNowMinute } from "@/lib/hooks/use-now-minute";
import { cn } from "@/lib/utils";

/**
 * The homepage's signature: a sample "Today" board where every task has a
 * departure time except one. Pressing its dashed time gives it a slot, so
 * the visitor does the app's one core move before signing up.
 * Sample data only; nothing is saved.
 */

interface Departure {
  id: string;
  quadrant: 1 | 2 | 3;
  title: string;
  est: string;
  due?: boolean;
  time: string | null;
}

const DEPARTURES: Departure[] = [
  {
    id: "bill",
    quadrant: 1,
    title: "Pay the electricity bill",
    est: "10m",
    due: true,
    time: "08:30",
  },
  {
    id: "proposal",
    quadrant: 1,
    title: "Finish the client proposal",
    est: "2h",
    due: true,
    time: "10:00",
  },
  {
    id: "ink",
    quadrant: 3,
    title: "Order printer ink for the office",
    est: "10m",
    time: "12:30",
  },
  {
    id: "meals",
    quadrant: 2,
    title: "Plan next week’s meals",
    est: "30m",
    time: "18:00",
  },
];

const WISH = {
  id: "dentist",
  quadrant: 2 as const,
  title: "Book a dentist appointment",
  est: "10m",
  slot: "17:30",
};

/** Ink weight by quadrant (DESIGN.md): Do 600, the rest 500. */
const TITLE_WEIGHT = { 1: "font-semibold", 2: "font-medium", 3: "font-medium" };

export function TodayBoard() {
  const now = useNowMinute();
  const [committed, setCommitted] = useState(false);

  const rows: Departure[] = [
    ...DEPARTURES,
    { ...WISH, time: committed ? WISH.slot : null },
  ].sort((a, b) =>
    a.time === b.time
      ? 0
      : a.time === null
        ? 1
        : b.time === null
          ? -1
          : a.time.localeCompare(b.time),
  );

  return (
    <div>
      <Board
        label="Today, a sample board"
        titleAs="h2"
        plate={
          <OutlinedPlate>
            <CalendarClockIcon className="size-4" aria-hidden />
          </OutlinedPlate>
        }
        title="Today"
        hint={now ? format(now, "EEE d MMM") : undefined}
        end={
          now && (
            <time
              dateTime={format(now, "HH:mm")}
              aria-label={`Current time ${format(now, "HH:mm")}`}
              className="font-condensed block border-r border-white/25 pr-3 text-lg font-semibold tabular-nums"
            >
              {format(now, "HH:mm")}
            </time>
          )
        }
        count={rows.length}
        showColumns
      >
        <ol className="divide-border divide-y">
          {rows.map((row) => (
            <li key={row.id} className="flex min-h-12 items-center">
              <span className="grid w-11 shrink-0 place-items-center">
                <QuadrantPlate quadrant={row.quadrant} size="md" />
                <span className="sr-only">Quadrant {row.quadrant}</span>
              </span>
              {row.time ? (
                <span
                  className={cn(
                    "bg-signal text-signal-foreground font-condensed flex h-9 w-[4.25rem] shrink-0 items-center justify-center rounded-[3px] text-[17px] font-bold tabular-nums",
                    row.id === WISH.id && "task-row-enter",
                  )}
                >
                  {row.time}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setCommitted(true)}
                  aria-label={`Give "${row.title}" a time`}
                  className="group/time focus-visible:ring-ring flex w-[4.25rem] shrink-0 items-center self-stretch rounded-[3px] outline-none focus-visible:ring-2"
                >
                  <TimeCellFace scheduled={null} />
                </button>
              )}
              <span className="min-w-0 flex-1 px-3 py-2">
                <span
                  className={cn(
                    "block text-[15px] leading-snug",
                    TITLE_WEIGHT[row.quadrant],
                  )}
                >
                  {row.title}
                </span>
                <span className="text-muted-foreground block text-xs">
                  {row.id === WISH.id ? (
                    committed ? (
                      <>Now it has a time · est. {row.est}</>
                    ) : (
                      <>No time yet, so it’s still a wish</>
                    )
                  ) : (
                    <>
                      {row.due && (
                        <span className="text-q1 font-semibold">
                          Due today ·{" "}
                        </span>
                      )}
                      est. {row.est}
                    </>
                  )}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </Board>
      <p
        aria-live="polite"
        className="text-muted-foreground mt-2 min-h-5 text-[13px]"
      >
        {committed
          ? `“${WISH.title}” now leaves at ${WISH.slot}.`
          : "Try it: press the dashed time to give the last task a slot."}
      </p>
    </div>
  );
}

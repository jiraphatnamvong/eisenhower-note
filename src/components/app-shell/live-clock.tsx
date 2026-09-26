"use client";

import { format } from "date-fns";

import { useNowMinute } from "@/lib/hooks/use-now-minute";

/** Wall clock in the header band (HH:mm). The server renders nothing, so
 *  hydration never disagrees with the client's time. */
export function LiveClock() {
  const now = useNowMinute();
  if (!now) return null;
  const time = format(now, "HH:mm");
  return (
    <time
      aria-label={`Current time ${time}`}
      className="text-band-foreground font-condensed hidden text-lg font-semibold tracking-wide tabular-nums sm:block"
    >
      {time}
    </time>
  );
}

"use client";

import { useSyncExternalStore } from "react";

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

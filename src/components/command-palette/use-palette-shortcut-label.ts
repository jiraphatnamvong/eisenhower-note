"use client";

import { useSyncExternalStore } from "react";

// The palette opens with Cmd+K on a Mac and Ctrl+K everywhere else; show
// the one this machine uses. The server renders the common case.
const noopSubscribe = () => () => {};
function isMac() {
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}
export function usePaletteShortcutLabel() {
  return useSyncExternalStore(
    noopSubscribe,
    () => (isMac() ? "⌘K" : "Ctrl K"),
    () => "Ctrl K",
  );
}

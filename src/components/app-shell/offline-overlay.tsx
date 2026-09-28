"use client";

import { WifiOffIcon } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";

function subscribe(callback: () => void) {
  window.addEventListener("offline", callback);
  window.addEventListener("online", callback);
  return () => {
    window.removeEventListener("offline", callback);
    window.removeEventListener("online", callback);
  };
}

/**
 * When the browser goes offline, cover the app with a clear,
 * designed state instead of letting interactions fail silently.
 * (The app is online-only; see docs/ARCHITECTURE.md §2.)
 */
export function OfflineOverlay() {
  const offline = useSyncExternalStore(
    subscribe,
    () => !navigator.onLine,
    () => false,
  );

  useEffect(() => {
    // Register the no-cache service worker (installability).
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  if (!offline) return null;

  return (
    <div
      role="alert"
      className="bg-background/95 fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 p-8 text-center backdrop-blur-sm"
    >
      <span className="bg-muted text-muted-foreground grid size-14 place-items-center rounded-2xl border">
        <WifiOffIcon className="size-7" />
      </span>
      <div>
        <h2 className="text-lg font-semibold tracking-tight">You’re offline</h2>
        <p className="text-muted-foreground mt-1 max-w-xs text-sm">
          Eisenhower Note needs a connection to sync your tasks. Everything you
          entered is safe — reconnect to continue.
        </p>
      </div>
      <Button onClick={() => window.location.reload()} className="min-h-11">
        Retry
      </Button>
    </div>
  );
}

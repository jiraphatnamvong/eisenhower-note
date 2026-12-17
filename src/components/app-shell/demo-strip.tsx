"use client";

import { useTransition } from "react";

import { signOut } from "@/app/actions/auth";
import { GUEST_LIFETIME_DAYS } from "@/lib/demo";
import { cn } from "@/lib/utils";

/**
 * Shown under the header band while a guest explores the demo: what this
 * workspace is, how long it lasts, and the way out. Neutral, like the
 * Supabase notice: yellow is committed time, red is due.
 */
export function DemoStrip({ className }: { className?: string }) {
  const [leaving, startLeaving] = useTransition();
  return (
    <section
      aria-label="Guest demo"
      className={cn(
        "bg-muted text-foreground flex min-h-9 flex-wrap items-center gap-x-3 border-b px-3 text-[13px] sm:px-4 lg:px-5",
        className,
      )}
    >
      <span className="caps text-[12px] font-bold">Guest demo</span>
      <span className="text-muted-foreground min-w-0 flex-1 py-1.5">
        Sample data, private to you.{" "}
        <span className="max-sm:hidden">
          It&rsquo;s deleted {GUEST_LIFETIME_DAYS} days after you started.
        </span>
      </span>
      <button
        type="button"
        disabled={leaving}
        onClick={() => startLeaving(() => signOut())}
        className="text-primary focus-visible:ring-ring -mx-1 rounded-[2px] px-1 font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-2 disabled:opacity-60 max-sm:min-h-11"
      >
        {leaving ? "Leaving…" : "Leave demo"}
      </button>
    </section>
  );
}

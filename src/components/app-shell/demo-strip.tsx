"use client";

import { useState, useTransition } from "react";

import { leaveDemo } from "@/app/actions/auth";
import { GUEST_LIFETIME_DAYS } from "@/lib/demo";
import { cn } from "@/lib/utils";

const linkClass =
  "text-primary focus-visible:ring-ring -mx-1 rounded-[2px] px-1 font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-2 disabled:opacity-60 max-sm:min-h-11";

/**
 * Shown under the header band while a guest explores the demo: what this
 * workspace is, how long it lasts, and the two ways out: sign up for real,
 * or leave for the homepage. Neutral, like the Supabase notice: yellow is
 * committed time, red is due.
 */
export function DemoStrip({ className }: { className?: string }) {
  const [pending, startLeaving] = useTransition();
  const [going, setGoing] = useState<"home" | "sign-up" | null>(null);

  function leave(then: "home" | "sign-up") {
    setGoing(then);
    startLeaving(() => leaveDemo(then));
  }

  return (
    <section
      aria-label="Guest demo"
      className={cn(
        "bg-muted text-foreground flex min-h-9 flex-wrap items-center gap-x-3 border-b px-3 text-[13px] sm:px-4 lg:px-5",
        className,
      )}
    >
      <span className="caps text-[12px] font-bold">Guest demo</span>
      {/* Phones keep the strip to one line: the label and the two ways
          out (the welcome note says the rest). */}
      <span className="text-muted-foreground min-w-0 flex-1 py-1.5 max-sm:hidden">
        Sample data, private to you. It&rsquo;s deleted {GUEST_LIFETIME_DAYS}{" "}
        days after you started.
      </span>
      <span className="ml-auto flex items-center gap-x-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => leave("sign-up")}
          className={linkClass}
        >
          {pending && going === "sign-up" ? "Opening…" : "Create an account"}
        </button>
        <span aria-hidden className="text-muted-foreground">
          ·
        </span>
        <button
          type="button"
          disabled={pending}
          onClick={() => leave("home")}
          className={linkClass}
        >
          {pending && going === "home" ? "Leaving…" : "Leave demo"}
        </button>
      </span>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

// Placeholders shown while a board's data is still loading, so the page
// keeps its real shape instead of claiming it is empty. Flat bars on the
// board's own seams; they breathe slowly (`.skeleton` in globals.css) and
// stay still under reduced motion. Hidden from screen readers: each page
// announces "Loading…" once through a status region instead.

const ROW_TITLE_WIDTHS = ["w-3/5", "w-2/5", "w-1/2", "w-1/3"];

/** One flat placeholder bar. On a navy band, pass `onBand`. */
export function SkeletonBar({
  className,
  onBand = false,
}: {
  className?: string;
  onBand?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "skeleton block rounded-[2px]",
        onBand ? "bg-band-foreground/20" : "bg-foreground/[0.09]",
        className,
      )}
    />
  );
}

/** A band count that isn't known yet. */
export function CountSkeleton({ className }: { className?: string }) {
  return <SkeletonBar onBand className={cn("h-2 w-5", className)} />;
}

/** Task rows in the real row anatomy: check · TIME · title · handle. */
export function TaskRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-hidden className="divide-border divide-y">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex min-h-12 items-stretch">
          <span className="grid w-11 shrink-0 place-items-center">
            <SkeletonBar className="size-[18px] rounded-[3px]" />
          </span>
          <span className="flex w-[4.25rem] shrink-0 items-center">
            <SkeletonBar className="h-9 w-full rounded-[3px]" />
          </span>
          <span className="flex min-w-0 flex-1 items-center px-3">
            <SkeletonBar
              className={cn(
                "h-3",
                ROW_TITLE_WIDTHS[i % ROW_TITLE_WIDTHS.length],
              )}
            />
          </span>
          <span className="w-10 shrink-0" />
        </div>
      ))}
    </div>
  );
}

/** Rows led by a small plate (rail rows) or a time plate (timeboxes). */
export function ListRowsSkeleton({
  rows = 3,
  lead = "plate",
}: {
  rows?: number;
  lead?: "plate" | "time";
}) {
  return (
    <div aria-hidden className="divide-border divide-y">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex min-h-11 items-center gap-3 px-3 py-1.5">
          {lead === "time" ? (
            <SkeletonBar className="h-9 w-14 shrink-0 rounded-[3px]" />
          ) : (
            <SkeletonBar className="size-5 shrink-0" />
          )}
          <SkeletonBar
            className={cn("h-3", ROW_TITLE_WIDTHS[i % ROW_TITLE_WIDTHS.length])}
          />
        </div>
      ))}
    </div>
  );
}

/** Screen-reader-only status: announces loading once per page. The region
 *  mounts empty and fills a frame later; text already present when a live
 *  region is inserted is not announced. */
export function LoadingStatus({
  loading,
  children,
}: {
  loading: boolean;
  children: React.ReactNode;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <p role="status" className="sr-only">
      {ready && loading ? children : null}
    </p>
  );
}

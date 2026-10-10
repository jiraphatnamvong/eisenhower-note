"use client";

import type { Task } from "@/lib/data";
import { QUADRANTS } from "@/lib/quadrants";
import { cn } from "@/lib/utils";
import { QuadrantPlate } from "@/components/board/plate";
import { SkeletonBar } from "@/components/board/skeleton";

/** Phones and tablets stack the boards; this sticky index jumps between
 *  them and keeps every board's load in view. */
export function BoardIndex({
  inbox,
  tasks,
  routines,
  loading = false,
}: {
  inbox: number;
  tasks: Task[];
  routines: number;
  loading?: boolean;
}) {
  const items = [
    { href: "#board-inbox", label: "Inbox", count: inbox, quadrant: null },
    ...QUADRANTS.map((q) => ({
      href: `#board-q${q.id}`,
      label: q.label,
      count: tasks.filter((t) => t.quadrant === q.id).length,
      quadrant: q.id,
    })),
    ...(routines > 0
      ? [
          {
            href: "#board-routines",
            label: "Routines",
            count: routines,
            quadrant: null,
          },
        ]
      : []),
  ];

  return (
    <nav
      aria-label="Boards"
      className="bg-background/95 sticky top-0 z-10 border-b backdrop-blur-sm lg:hidden"
    >
      <ul className="flex [scrollbar-width:none] gap-1 overflow-x-auto px-3 py-1.5">
        {items.map((item) => (
          <li key={item.href} className="shrink-0">
            <a
              href={item.href}
              className="hover:bg-muted focus-visible:ring-ring font-condensed flex min-h-11 items-center gap-1.5 rounded-[3px] px-2 text-[13px] font-semibold tracking-[0.03em] uppercase outline-none focus-visible:ring-2"
            >
              {item.quadrant && (
                <QuadrantPlate quadrant={item.quadrant} size="md" />
              )}
              <span className={cn(item.quadrant && "sr-only sm:not-sr-only")}>
                {item.label}
              </span>
              {loading ? (
                <SkeletonBar className="h-2 w-3" />
              ) : (
                <span className="text-muted-foreground tabular-nums">
                  {item.count}
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

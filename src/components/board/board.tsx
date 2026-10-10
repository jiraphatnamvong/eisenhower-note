import type { Ref } from "react";

import { cn } from "@/lib/utils";

import { CountSkeleton } from "./skeleton";

/**
 * A departure board: enamel header band (plate · name · hint · count) over
 * rule-divided rows. Used by the inbox, the four quadrants, and routines.
 */
export function Board({
  ref,
  id,
  label,
  plate,
  title,
  titleAs = "h3",
  hint,
  count,
  highlight,
  notice,
  showColumns,
  className,
  children,
}: {
  ref?: Ref<HTMLElement>;
  id?: string;
  label: string;
  plate: React.ReactNode;
  title: string;
  titleAs?: "h2" | "h3";
  hint?: string;
  /** null while the board's data is still loading. */
  count: number | null;
  /** Drop-target outline while a row is dragged over the board. */
  highlight?: string | false;
  notice?: React.ReactNode;
  showColumns?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      ref={ref}
      id={id}
      aria-label={label}
      aria-busy={count === null || undefined}
      className={cn(
        "bg-card relative scroll-mt-14 overflow-hidden rounded-[4px] border outline-offset-2 transition-[outline-color] duration-150",
        highlight ? cn("outline-2", highlight) : "outline-transparent",
        className,
      )}
    >
      <BoardBand
        plate={plate}
        title={title}
        titleAs={titleAs}
        hint={hint}
        count={count}
        countNoun={count === 1 ? "task" : "tasks"}
      />
      {notice}
      {showColumns && (
        <div
          aria-hidden
          className="text-muted-foreground bg-muted/70 caps flex h-7 items-center border-b text-[10.5px] font-semibold"
        >
          <span className="w-11 shrink-0" />
          <span className="w-[4.25rem] shrink-0 text-center">Time</span>
          <span className="px-3">Task</span>
        </div>
      )}
      {children}
    </section>
  );
}

/** Rows container: 1px rules between rows, nothing else. */
export function BoardRows({ children }: { children: React.ReactNode }) {
  return <div className="divide-border divide-y">{children}</div>;
}

/** A row-height note for an empty board. */
export function BoardEmpty({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground flex min-h-14 items-center px-4 py-3 text-sm text-pretty">
      {/* One flex item, so mixed text and inline elements flow as a sentence
          instead of becoming separate columns. */}
      <span>{children}</span>
    </p>
  );
}

/**
 * The enamel header band on its own — plate, name, optional hint, optional
 * count — for boards that aren't a task list (triage, empty states).
 */
export function BoardBand({
  plate,
  title,
  titleAs: Title = "span",
  hint,
  count,
  countNoun,
  countHidden = false,
}: {
  plate: React.ReactNode;
  title: string;
  titleAs?: "h2" | "h3" | "span";
  hint?: string;
  /** null shows a placeholder while the count is loading. */
  count?: number | null;
  /** Read after the count by screen readers ("3 tasks"). */
  countNoun?: string;
  /** Hide the count from screen readers when it repeats nearby text. */
  countHidden?: boolean;
}) {
  return (
    <div className="bg-band text-band-foreground flex min-h-11 items-center gap-3 px-3">
      {plate}
      <Title className="caps text-[15px] font-bold">{title}</Title>
      {hint && (
        <span className="text-band-muted hidden truncate text-xs sm:inline">
          {hint}
        </span>
      )}
      {count === null && <CountSkeleton className="ml-auto" />}
      {count !== undefined && count !== null && (
        <span
          aria-hidden={countHidden || undefined}
          className="font-condensed ml-auto text-lg font-semibold tabular-nums"
        >
          {count}
          {countNoun && <span className="sr-only"> {countNoun}</span>}
        </span>
      )}
    </div>
  );
}

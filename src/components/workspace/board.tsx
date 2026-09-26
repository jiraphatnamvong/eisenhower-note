import type { Ref } from "react";

import { cn } from "@/lib/utils";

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
  titleAs: Title = "h3",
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
  count: number;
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
      className={cn(
        "bg-card relative scroll-mt-14 overflow-hidden rounded-[4px] border outline-offset-2 transition-[outline-color] duration-150",
        highlight ? cn("outline-2", highlight) : "outline-transparent",
        className,
      )}
    >
      <div className="bg-band text-band-foreground flex min-h-11 items-center gap-3 px-3">
        {plate}
        <Title className="font-condensed text-[15px] font-bold tracking-[0.04em] uppercase">
          {title}
        </Title>
        {hint && (
          <span className="text-band-muted hidden truncate text-xs sm:inline">
            {hint}
          </span>
        )}
        <span className="font-condensed ml-auto text-lg font-semibold tabular-nums">
          {count}
          <span className="sr-only"> {count === 1 ? "task" : "tasks"}</span>
        </span>
      </div>
      {notice}
      {showColumns && (
        <div
          aria-hidden
          className="text-muted-foreground bg-muted/70 font-condensed flex h-7 items-center border-b text-[10.5px] font-semibold tracking-[0.04em] uppercase"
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

/** Square sign plate: a quadrant's numeral on its signal color, or an
 *  outlined glyph for the inbox and routines lanes. */
export function Plate({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "font-condensed grid size-7 shrink-0 place-items-center rounded-[3px] text-[17px] leading-none font-bold text-white tabular-nums",
        className,
      )}
    >
      {children}
    </span>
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
      {children}
    </p>
  );
}

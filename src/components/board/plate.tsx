import { cn } from "@/lib/utils";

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

/** Outlined plate on a navy band, holding a line icon (or a count) — used
 *  for boards that are not a quadrant: Inbox, Routines, Notes, Dashboard. */
export function OutlinedPlate({ children }: { children: React.ReactNode }) {
  return (
    <Plate className="text-band-foreground ring-1 ring-white/40 ring-inset">
      {children}
    </Plate>
  );
}

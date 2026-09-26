import type { QuadrantId } from "@/lib/data";
import { quadrantById } from "@/lib/quadrants";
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

const QUADRANT_PLATE_SIZE = {
  /** Month-view chips. */
  xs: "size-3.5 rounded-[2px] text-[10px]",
  /** Timetable blocks, today's timeboxes. */
  sm: "size-[18px] rounded-[2px] text-[12px]",
  /** Rail rows, phone board index. */
  md: "size-5 rounded-[2px] text-[12px]",
  /** Board bands (the default plate). */
  band: "",
  /** Triage choices. */
  lg: "size-8 text-[19px]",
} as const;

/** A quadrant's numeral on its signal color — the one way the app shows
 *  which quadrant something belongs to (never color alone). */
export function QuadrantPlate({
  quadrant,
  size = "band",
}: {
  quadrant: Exclude<QuadrantId, 0>;
  size?: keyof typeof QUADRANT_PLATE_SIZE;
}) {
  return (
    <Plate
      className={cn(QUADRANT_PLATE_SIZE[size], quadrantById(quadrant)?.plate)}
    >
      {quadrant}
    </Plate>
  );
}

import { format } from "date-fns";

/** The ink NOW mark: current time on a small plate, then a 2px rule. The
 *  caller positions it (a list row, or absolutely on the timetable). NOW is
 *  always ink — never yellow (committed time) or red (due). */
export function NowRule({ now }: { now: Date }) {
  return (
    <>
      <span className="bg-foreground text-background font-condensed rounded-[2px] px-1 text-[12px] leading-[18px] font-bold tabular-nums">
        {format(now, "HH:mm")}
      </span>
      <span className="bg-foreground h-0.5 flex-1" />
    </>
  );
}

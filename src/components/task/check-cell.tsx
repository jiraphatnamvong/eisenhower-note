"use client";

import { Checkbox } from "@/components/ui/checkbox";

/** A task's checkbox in a 44px cell: the whole cell is the hit area (the
 *  label forwards clicks), the box itself stays 18px. */
export function CheckCell({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean | "indeterminate") => void;
}) {
  return (
    <label className="grid w-11 shrink-0 cursor-pointer place-items-center">
      <Checkbox
        aria-label={label}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="border-foreground/40 size-[18px] rounded-[3px]"
      />
    </label>
  );
}

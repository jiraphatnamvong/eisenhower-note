"use client";

import { format, isToday } from "date-fns";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useState } from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { Note } from "@/lib/data";
import { cn } from "@/lib/utils";

/** First non-empty line of the body as plain text: list/heading markers
 *  and inline markdown (bold, italics, code, links) stripped. */
function preview(contentMd: string): string {
  const line = contentMd
    .split("\n")
    .map((l) =>
      l
        .replace(/^\s*(?:[-*+>#]+|\d+[.)])\s*/, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/[*_`~]/g, "")
        .trim(),
    )
    .find((l) => l.length > 0);
  return line ?? "No additional text";
}

/** Today's edits read as a time, older ones as a date. */
function editedAt(iso: string): string {
  const d = new Date(iso);
  return isToday(d) ? format(d, "HH:mm") : format(d, "MMM d");
}

export function NoteSwitcher({
  current,
  notes,
  onPick,
}: {
  current: string;
  notes: Note[];
  onPick: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const currentNote = notes.find((n) => n.id === current);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="focus-visible:ring-band-foreground flex min-h-11 min-w-0 items-center gap-2 rounded-sm px-1.5 text-left outline-none hover:bg-white/[0.08] focus-visible:ring-2"
        >
          <span className="font-condensed truncate text-[15px] font-bold tracking-[0.04em] uppercase">
            {currentNote?.title.trim() || "Untitled note"}
          </span>
          <ChevronDownIcon
            className="text-band-muted size-4 shrink-0"
            aria-hidden
          />
          <span className="font-condensed text-band-muted hidden shrink-0 text-[13px] font-semibold tabular-nums sm:inline">
            {notes.length} {notes.length === 1 ? "note" : "notes"}
          </span>
        </button>
      </PopoverTrigger>
      {/* Flat like every board: a 1px frame and seams, no resting shadow. */}
      <PopoverContent
        align="start"
        collisionPadding={12}
        className="w-[min(24rem,calc(100vw-1.5rem))] gap-0 rounded-[4px] border p-0 shadow-none ring-0"
      >
        <ul className="max-h-[60vh] divide-y overflow-y-auto">
          {notes.map((note) => {
            const isCurrent = note.id === current;
            return (
              <li key={note.id}>
                <button
                  type="button"
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => {
                    onPick(note.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "focus-visible:ring-ring flex min-h-12 w-full items-start gap-2 py-2 pr-3 pl-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset",
                    isCurrent ? "bg-muted" : "hover:bg-muted/60",
                  )}
                >
                  <span className="grid w-4 shrink-0 place-items-center pt-1">
                    {isCurrent && <CheckIcon className="size-4" aria-hidden />}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-baseline gap-2">
                      <span
                        className={cn(
                          "truncate text-[15px]",
                          isCurrent ? "font-semibold" : "font-medium",
                        )}
                      >
                        {note.title.trim() || "Untitled note"}
                      </span>
                      <span className="font-condensed text-muted-foreground ml-auto shrink-0 text-[13px] font-semibold tabular-nums">
                        {editedAt(note.updated_at)}
                      </span>
                    </span>
                    <span className="text-muted-foreground truncate text-[13px]">
                      {preview(note.content_md)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

"use client";

import { CornerDownLeftIcon, PlusIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useCreateTask } from "@/lib/hooks/use-tasks";
import { useUIStore } from "@/lib/store/ui";

/** One-field capture into the inbox (FR-M2, G1: under 3 seconds). */
export function QuickAdd() {
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const createTask = useCreateTask();
  const focusToken = useUIStore((s) => s.quickAddFocusToken);

  useEffect(() => {
    if (focusToken > 0) inputRef.current?.focus();
  }, [focusToken]);

  function submit() {
    const trimmed = title.trim();
    if (!trimmed || createTask.isPending) return;
    createTask.mutate(trimmed, { onSuccess: () => setTitle("") });
  }

  return (
    <div className="focus-within:bg-muted/70 focus-within:ring-ring flex items-center border-b transition-colors focus-within:ring-2 focus-within:ring-inset">
      <PlusIcon
        className="text-muted-foreground mx-3.5 size-4 shrink-0"
        aria-hidden
      />
      <input
        ref={inputRef}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
        }}
        placeholder="Add a task… (Enter)"
        aria-label="Add a task to inbox"
        className="placeholder:text-muted-foreground h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none"
      />
      {title.trim() && (
        <kbd className="text-muted-foreground mr-3 hidden items-center gap-1 font-sans text-xs sm:flex">
          <CornerDownLeftIcon className="size-3.5" aria-hidden />
          Enter
        </kbd>
      )}
    </div>
  );
}

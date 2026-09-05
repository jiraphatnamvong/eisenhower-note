"use client";

import { useEffect, useRef, useState } from "react";

import { Input } from "@/components/ui/input";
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
    <Input
      ref={inputRef}
      value={title}
      onChange={(e) => setTitle(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") submit();
      }}
      placeholder="+ Add a task… (Enter)"
      aria-label="Add a task to inbox"
      className="bg-muted/50 min-h-11 border-dashed"
    />
  );
}

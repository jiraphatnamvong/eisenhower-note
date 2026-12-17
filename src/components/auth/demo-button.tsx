"use client";

import { ArrowRightIcon } from "lucide-react";
import { startTransition, useActionState, useEffect } from "react";

import { startDemo, type AuthFormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { AuthFeedback } from "./auth-board";

const initialState: AuthFormState = {};

/** yyyy-mm-dd on the visitor's own clock. */
function localToday(now: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * "Try the demo": signs the visitor in as a guest with a sample workspace
 * laid out on their own clock (see startDemo). Used on the sign-in page and
 * the homepage; `className` styles the button, errors show below it.
 */
export function DemoButton({
  variant = "outline",
  className,
  disabled,
  onPendingChange,
}: {
  variant?: "outline" | "default";
  className?: string;
  disabled?: boolean;
  onPendingChange?: (pending: boolean) => void;
}) {
  const [state, action, pending] = useActionState(startDemo, initialState);

  // Lets a neighbouring form lock itself while the demo opens, and unlock
  // again if it fails.
  useEffect(() => onPendingChange?.(pending), [pending, onPendingChange]);

  function openDemo() {
    const now = new Date();
    const fields = new FormData();
    fields.set("today", localToday(now));
    fields.set("offset", String(now.getTimezoneOffset()));
    startTransition(() => action(fields));
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        onClick={openDemo}
        disabled={pending || disabled}
        className={cn("min-h-11 font-semibold", className)}
      >
        {pending ? "Opening the demo…" : "Try the demo"}
        {!pending && <ArrowRightIcon data-icon="inline-end" />}
      </Button>
      <AuthFeedback error={state.error} />
    </>
  );
}

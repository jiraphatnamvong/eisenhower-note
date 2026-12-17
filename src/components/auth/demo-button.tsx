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
 * Starts the guest demo (startDemo) with the visitor's own date and time
 * zone, so the sample workspace is laid out on their clock.
 */
export function useStartDemo() {
  const [state, action, pending] = useActionState(
    async (prev: AuthFormState, fields: FormData): Promise<AuthFormState> => {
      try {
        return await startDemo(prev, fields);
      } catch (error) {
        // The request never reached the server (offline, dropped): show it
        // here with a retry, not the app's "couldn't load" page. Anything
        // else (including the redirect into the demo) goes on as before.
        if (error instanceof TypeError) {
          return {
            error:
              "Could not reach the server. Check your connection and try again.",
          };
        }
        throw error;
      }
    },
    initialState,
  );
  function start() {
    const now = new Date();
    const fields = new FormData();
    fields.set("today", localToday(now));
    fields.set("offset", String(now.getTimezoneOffset()));
    startTransition(() => action(fields));
  }
  return { error: state.error, pending, start };
}

/**
 * "Try the demo": signs the visitor in as a guest with a sample workspace
 * laid out on their own clock (see startDemo). Used on the sign-in page and
 * the homepage (/demo starts it on arrival); `className` styles the button, errors show below it.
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
  const { error, pending, start } = useStartDemo();

  // Lets a neighbouring form lock itself while the demo opens, and unlock
  // again if it fails.
  useEffect(() => onPendingChange?.(pending), [pending, onPendingChange]);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        onClick={start}
        disabled={pending || disabled}
        className={cn("min-h-11 font-semibold", className)}
      >
        {pending ? "Opening the demo…" : "Try the demo"}
        {!pending && <ArrowRightIcon data-icon="inline-end" />}
      </Button>
      <AuthFeedback error={error} />
    </>
  );
}

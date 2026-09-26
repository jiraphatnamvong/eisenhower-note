"use client";

import Link from "next/link";
import { useActionState } from "react";

import { updatePassword, type AuthFormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { AuthBoard, AuthFeedback, AuthField } from "./auth-board";

const initialState: AuthFormState = {};

/** /reset-password — reached from the emailed link; set a new password. */
export function ResetPasswordScreen({ configured }: { configured: boolean }) {
  const [state, formAction, pending] = useActionState(
    updatePassword,
    initialState,
  );

  return (
    <AuthBoard
      title="Choose a new password"
      lede="At least 6 characters"
      configured={configured}
    >
      {state.message ? (
        <div className="space-y-4">
          <AuthFeedback message={state.message} />
          <Button asChild className="min-h-11 w-full">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      ) : (
        <form action={formAction} className="space-y-4">
          <AuthField label="New password" htmlFor="password">
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              minLength={6}
              required
              className="min-h-11"
            />
          </AuthField>
          <AuthField label="Confirm new password" htmlFor="confirm">
            <Input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              minLength={6}
              required
              className="min-h-11"
            />
          </AuthField>

          <AuthFeedback error={state.error} />

          <Button type="submit" disabled={pending} className="min-h-11 w-full">
            {pending ? "Working…" : "Update password"}
          </Button>
        </form>
      )}
    </AuthBoard>
  );
}

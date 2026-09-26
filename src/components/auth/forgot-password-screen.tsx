"use client";

import Link from "next/link";
import { useActionState } from "react";

import { requestPasswordReset, type AuthFormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  AuthBoard,
  AuthFeedback,
  AuthField,
  authLinkClass,
} from "./auth-board";

const initialState: AuthFormState = {};

/** /forgot-password — email a reset link. */
export function ForgotPasswordScreen({
  configured,
  linkExpired,
}: {
  configured: boolean;
  linkExpired: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    initialState,
  );

  return (
    <AuthBoard
      title="Reset your password"
      lede="We’ll email you a link to choose a new password"
      configured={configured}
      footer={
        <>
          Remembered it?
          <Link href="/login" className={`${authLinkClass} px-1 py-3`}>
            Back to sign in
          </Link>
        </>
      }
    >
      <form action={formAction} className="space-y-4">
        {linkExpired && (
          <p role="alert" className="text-destructive text-sm font-medium">
            That reset link is invalid or has expired. Request a new one below.
          </p>
        )}

        <AuthField label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            className="min-h-11"
          />
        </AuthField>

        <AuthFeedback error={state.error} message={state.message} />

        <Button type="submit" disabled={pending} className="min-h-11 w-full">
          {pending ? "Working…" : "Send reset link"}
        </Button>
      </form>
    </AuthBoard>
  );
}

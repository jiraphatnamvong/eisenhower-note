"use client";

import Link from "next/link";
import { useActionState } from "react";

import { requestPasswordReset, type AuthFormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthFormState = {};

export function ForgotPasswordForm({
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
    <main className="bg-muted/40 flex min-h-dvh items-center justify-center p-4">
      <div className="bg-card w-full max-w-sm rounded-xl border p-8 shadow-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <span className="bg-primary text-primary-foreground grid size-9 place-items-center rounded-md text-lg font-black">
            E
          </span>
          <div className="text-center">
            <h1 className="text-lg font-semibold tracking-tight">
              Reset your password
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              We’ll email you a link to choose a new password
            </p>
          </div>
        </div>

        {!configured && (
          <p className="border-signal/60 bg-signal/15 text-foreground mb-4 rounded-md border px-3 py-2 text-xs">
            Supabase is not configured — auth calls will fail until you set real
            credentials in <code>.env.local</code>.
          </p>
        )}

        {linkExpired && (
          <p role="alert" className="text-destructive mb-4 text-sm">
            That reset link is invalid or has expired. Request a new one below.
          </p>
        )}

        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              className="min-h-11"
            />
          </div>

          {state.error && (
            <p role="alert" className="text-destructive text-sm">
              {state.error}
            </p>
          )}
          {state.message && (
            <p role="status" className="text-q2 text-sm">
              {state.message}
            </p>
          )}

          <Button type="submit" disabled={pending} className="min-h-11 w-full">
            {pending ? "Working…" : "Send reset link"}
          </Button>
        </form>

        <p className="text-muted-foreground mt-6 text-center text-sm">
          Remembered it?{" "}
          <Link
            href="/login"
            className="text-primary font-medium underline-offset-4 hover:underline"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";

import { updatePassword, type AuthFormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: AuthFormState = {};

export function ResetPasswordForm({ configured }: { configured: boolean }) {
  const [state, formAction, pending] = useActionState(
    updatePassword,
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
              Choose a new password
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              At least 6 characters
            </p>
          </div>
        </div>

        {!configured && (
          <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
            Supabase is not configured — auth calls will fail until you set real
            credentials in <code>.env.local</code>.
          </p>
        )}

        {state.message ? (
          <div className="space-y-4">
            <p role="status" className="text-sm text-emerald-600">
              {state.message}
            </p>
            <Button asChild className="min-h-11 w-full">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        ) : (
          <form action={formAction} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="password">New password</Label>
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
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm">Confirm new password</Label>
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
            </div>

            {state.error && (
              <p role="alert" className="text-destructive text-sm">
                {state.error}
              </p>
            )}

            <Button
              type="submit"
              disabled={pending}
              className="min-h-11 w-full"
            >
              {pending ? "Working…" : "Update password"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}

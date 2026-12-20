"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { login, signup, type AuthFormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROUTES } from "@/lib/routes";

import {
  AuthBoard,
  AuthFeedback,
  AuthField,
  authLinkClass,
} from "./auth-board";
import { DemoButton } from "./demo-button";

const initialState: AuthFormState = {};

/** /login signs in; /signup ("Create your account") makes an account. Each
 *  links to the other, so the address always names the form on screen. */
export function LoginScreen({
  configured,
  mode,
}: {
  configured: boolean;
  mode: "sign-in" | "sign-up";
}) {
  const action = mode === "sign-in" ? login : signup;
  const [state, formAction, pending] = useActionState(action, initialState);
  const [demoPending, setDemoPending] = useState(false);

  return (
    <AuthBoard
      title="Eisenhower Note"
      lede={
        mode === "sign-in" ? "Sign in to your workspace" : "Create your account"
      }
      configured={configured}
      aside={
        <div className="space-y-3">
          <p className="text-muted-foreground text-sm">
            Just looking? Open a sample workspace. No account needed.
          </p>
          <DemoButton
            className="w-full"
            disabled={pending}
            onPendingChange={setDemoPending}
          />
        </div>
      }
      footer={
        <>
          {mode === "sign-in"
            ? "Don’t have an account?"
            : "Already have an account?"}
          <Link
            href={mode === "sign-in" ? ROUTES.signUp : ROUTES.login}
            className={`${authLinkClass} inline-flex min-h-11 items-center px-1`}
          >
            {mode === "sign-in" ? "Sign up" : "Sign in"}
          </Link>
        </>
      }
    >
      <form action={formAction} className="space-y-4">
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
        <AuthField
          label="Password"
          htmlFor="password"
          aside={
            mode === "sign-in" && (
              <Link
                href="/forgot-password"
                className={`${authLinkClass} text-xs`}
              >
                Forgot password?
              </Link>
            )
          }
        >
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={
              mode === "sign-in" ? "current-password" : "new-password"
            }
            placeholder="••••••••"
            minLength={6}
            required
            className="min-h-11"
          />
        </AuthField>

        <AuthFeedback error={state.error} message={state.message} />

        <Button
          type="submit"
          disabled={pending || demoPending}
          className="min-h-11 w-full"
        >
          {pending
            ? "Working…"
            : mode === "sign-in"
              ? "Sign in"
              : "Create account"}
        </Button>
      </form>
    </AuthBoard>
  );
}

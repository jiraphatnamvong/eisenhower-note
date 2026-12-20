"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { useHasSession } from "@/lib/hooks/use-has-session";
import { ROUTES } from "@/lib/routes";

/**
 * The homepage header's way in: "Sign in", or "Open workspace" once the
 * browser turns out to hold a session. Decided in the browser so "/"
 * stays one static page for everyone.
 */
export function HomeAccountLink({ configured }: { configured: boolean }) {
  const signedIn = useHasSession(configured);
  return (
    <Button
      asChild
      variant="band-outline"
      size="band"
      className="max-sm:min-h-11"
    >
      {signedIn ? (
        <Link href={ROUTES.matrix}>Open workspace</Link>
      ) : (
        <Link href={ROUTES.login}>Sign in</Link>
      )}
    </Button>
  );
}

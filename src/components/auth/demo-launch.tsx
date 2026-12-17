"use client";

import { LoaderIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";

import { AuthBoard, AuthFeedback, authLinkClass } from "./auth-board";
import { useStartDemo } from "./demo-button";

/**
 * /demo: a link that opens the guest demo on arrival, for sharing (a CV,
 * a message). It starts in the browser, which knows the visitor's date and
 * time zone; link previews and crawlers don't run it, so they never create
 * a guest. If it fails, the error and a Try again button stay on screen.
 */
export function DemoLaunch({ configured }: { configured: boolean }) {
  const { error, pending, start } = useStartDemo();
  const started = useRef(false);

  useEffect(() => {
    // Once per visit, even when React runs effects twice in development.
    if (!configured || started.current) return;
    started.current = true;
    start();
  }, [configured, start]);

  const failed = Boolean(error) && !pending;

  return (
    <AuthBoard
      title="Guest demo"
      lede="A private sample workspace, no account needed. It’s deleted 7 days after you start."
      configured={configured}
      footer={
        <>
          <Link href="/" className={authLinkClass}>
            Home
          </Link>
          <span aria-hidden>·</span>
          <Link href="/login" className={authLinkClass}>
            Sign in
          </Link>
        </>
      }
    >
      {failed ? (
        <div className="space-y-3">
          <AuthFeedback error={error} />
          <Button
            type="button"
            onClick={start}
            className="min-h-11 w-full font-semibold"
          >
            Try again
          </Button>
        </div>
      ) : (
        <p role="status" className="flex min-h-11 items-center gap-2 text-sm">
          {configured && (
            <LoaderIcon
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden
            />
          )}
          {configured
            ? "Opening the demo…"
            : "The demo can’t open until Supabase is set up."}
        </p>
      )}
    </AuthBoard>
  );
}

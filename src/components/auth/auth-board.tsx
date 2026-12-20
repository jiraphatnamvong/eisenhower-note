import { CheckIcon } from "lucide-react";
import Link from "next/link";

import { BrandMark } from "@/components/app-shell/brand-mark";
import { SupabaseNotice } from "@/components/app-shell/supabase-notice";
import { ROUTES } from "@/lib/routes";

/**
 * The station entrance: one centered board for the signed-out screens
 * (sign in / sign up, forgot password, choose a new password). Enamel band
 * with the brand mark (a link to the homepage) and the screen's title, a lede strip, the form, an
 * optional aside section, and an optional footer strip for the way back.
 */
export function AuthBoard({
  title,
  lede,
  configured,
  aside,
  footer,
  children,
}: {
  /** The page heading, set in the band. */
  title: string;
  lede: string;
  /** False when Supabase credentials are missing: shows the setup notice. */
  configured: boolean;
  /** A second section under its own seam, after the form (the demo). */
  aside?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="bg-background text-foreground flex min-h-dvh items-start justify-center px-3 pt-10 pb-8 sm:items-center sm:px-5 sm:py-10">
      <section className="bg-card w-full max-w-[24rem] overflow-hidden rounded-[4px] border">
        <div className="bg-band text-band-foreground flex min-h-12 items-center gap-3 px-3">
          {/* The way back to the homepage. Negative margins keep the 44px
              target from moving the mark or the title. */}
          <Link
            href={ROUTES.home}
            aria-label="Eisenhower Note homepage"
            className="focus-visible:ring-band-foreground -mx-2.5 grid min-h-11 min-w-11 place-items-center rounded-sm outline-none focus-visible:ring-2"
          >
            <BrandMark />
          </Link>
          <h1 className="caps text-[15px] font-bold">{title}</h1>
        </div>
        <p className="text-muted-foreground bg-muted/70 border-b px-4 py-2.5 text-[13px] sm:px-5">
          {lede}
        </p>

        {!configured && (
          <SupabaseNotice
            notice="not-configured"
            effect="Signing in won’t work until then."
            className="sm:px-5"
          />
        )}

        <div className="p-4 sm:p-5">{children}</div>

        {aside && <div className="border-t p-4 sm:p-5">{aside}</div>}

        {footer && (
          <p className="text-muted-foreground flex min-h-12 flex-wrap items-center justify-center gap-x-1 border-t px-4 text-sm">
            {footer}
          </p>
        )}
      </section>
    </main>
  );
}

/** A labelled field row: label (with an optional aside) over the input. */
export function AuthField({
  label,
  htmlFor,
  aside,
  children,
}: {
  label: string;
  htmlFor: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex min-h-5 items-center justify-between gap-3">
        <label htmlFor={htmlFor} className="text-sm font-semibold">
          {label}
        </label>
        {aside}
      </div>
      {children}
    </div>
  );
}

/** Form-level feedback: an error (red, announced as an alert) or a
 *  confirmation (neutral with a check — green is Q2's, not "success"). */
export function AuthFeedback({
  error,
  message,
}: {
  error?: string;
  message?: string;
}) {
  return (
    <>
      {error && (
        <p role="alert" className="text-destructive text-sm font-medium">
          {error}
        </p>
      )}
      {message && (
        <p
          role="status"
          className="bg-muted flex gap-2 rounded-[4px] border px-3 py-2 text-sm"
        >
          <CheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {message}
        </p>
      )}
    </>
  );
}

/** Inline text link / text button in the auth screens' ink. */
export const authLinkClass =
  "text-primary font-semibold underline-offset-4 hover:underline focus-visible:ring-ring rounded-[2px] outline-none focus-visible:ring-2";

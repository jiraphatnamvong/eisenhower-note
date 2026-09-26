import type { AuthNotice } from "@/lib/auth/resolve-auth";
import { cn } from "@/lib/utils";

/**
 * The strip shown when Supabase isn't set up or can't be reached. Neutral on
 * purpose: yellow is committed time, red is due. `effect` says what this
 * screen can't do meanwhile.
 */
export function SupabaseNotice({
  notice,
  effect,
  className,
}: {
  notice: Exclude<AuthNotice, null>;
  effect?: string;
  className?: string;
}) {
  return (
    <p
      role="alert"
      className={cn(
        "border-border bg-muted text-foreground border-b px-4 py-2 text-xs",
        className,
      )}
    >
      {notice === "not-configured" ? (
        <>
          Supabase is not configured — set real credentials in{" "}
          <code>.env.local</code> (see <code>docs/SUPABASE_SETUP.md</code>).
        </>
      ) : (
        "Can’t reach Supabase right now."
      )}
      {effect && ` ${effect}`}
    </p>
  );
}

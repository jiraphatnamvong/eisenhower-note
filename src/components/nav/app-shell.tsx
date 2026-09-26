"use client";

import Link from "next/link";

import { CommandPalette } from "@/components/palette/command-palette";
import { SchedulePicker } from "@/components/calendar/schedule-picker";
import { OfflineOverlay } from "@/components/offline-overlay";
import { AppHeader } from "@/components/workspace/app-header";
import { TaskSheet } from "@/components/workspace/task-sheet";
import { cn } from "@/lib/utils";

import { NAV_ITEMS, useNavActive } from "./nav-items";

export type WorkspaceNotice = "not-configured" | "connection-error" | null;

/**
 * Authed app chrome: one enamel header band (with the page tabs on
 * desktop), a bottom tab bar on phones. Global overlays (task sheet,
 * schedule picker, palette, offline) live here so they work on every page.
 */
export function AppShell({
  userEmail,
  notice,
  children,
}: {
  userEmail: string | null;
  notice: WorkspaceNotice;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background text-foreground flex h-dvh flex-col overflow-hidden">
      <AppHeader userEmail={userEmail} />
      {notice && (
        <div
          role="alert"
          className="border-border bg-muted text-foreground shrink-0 border-b px-4 py-2 text-xs"
        >
          {notice === "not-configured" ? (
            <>
              Supabase is not configured — set real credentials in{" "}
              <code>.env.local</code> (see <code>docs/SUPABASE_SETUP.md</code>
              ). Task data won’t load until then.
            </>
          ) : (
            "Can’t reach Supabase right now. Your data is safe; retry below."
          )}
        </div>
      )}
      {/* pb clears the fixed bottom tab bar on phones */}
      <main className="flex min-h-0 flex-1 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        {children}
      </main>

      {/* Phone bottom tab bar */}
      <nav
        aria-label="Primary"
        className="bg-band text-band-foreground fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV_ITEMS.map((item) => (
          <TabLink key={item.href} {...item} />
        ))}
      </nav>

      <TaskSheet />
      <SchedulePicker />
      <CommandPalette />
      <OfflineOverlay />
    </div>
  );
}

function TabLink({
  href,
  label,
  icon: Icon,
  exact,
}: (typeof NAV_ITEMS)[number]) {
  const active = useNavActive(href, exact);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "text-band-muted font-condensed relative flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold tracking-[0.03em] uppercase transition-colors",
        active &&
          "text-band-foreground before:bg-band-foreground before:absolute before:inset-x-5 before:top-0 before:h-[3px]",
      )}
    >
      <Icon className="size-5" aria-hidden />
      {label}
    </Link>
  );
}

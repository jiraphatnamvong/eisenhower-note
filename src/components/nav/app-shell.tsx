"use client";

import {
  CalendarIcon,
  LayoutGridIcon,
  RadarIcon,
  StickyNoteIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { CommandPalette } from "@/components/palette/command-palette";
import { SchedulePicker } from "@/components/calendar/schedule-picker";
import { OfflineOverlay } from "@/components/offline-overlay";
import { AppHeader } from "@/components/workspace/app-header";
import { TaskSheet } from "@/components/workspace/task-sheet";
import { cn } from "@/lib/utils";

export type WorkspaceNotice = "not-configured" | "connection-error" | null;

const NAV_ITEMS = [
  { href: "/", label: "Matrix", icon: LayoutGridIcon, exact: true },
  { href: "/notes", label: "Notes", icon: StickyNoteIcon, exact: false },
  { href: "/calendar", label: "Calendar", icon: CalendarIcon, exact: false },
  { href: "/dashboard", label: "Dashboard", icon: RadarIcon, exact: false },
] as const;

/**
 * Authed app chrome: slim sidebar on desktop, bottom tab bar on phones.
 * Global overlays (task sheet, schedule picker, palette, offline) live here
 * so they work on every page.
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
    <div className="bg-muted/40 text-foreground flex h-dvh overflow-hidden">
      {/* Desktop sidebar */}
      <nav
        aria-label="Primary"
        className="bg-card hidden w-52 shrink-0 flex-col border-r lg:flex"
      >
        <Link
          href="/"
          className="flex items-center gap-2 px-4 py-3.5 text-base font-bold tracking-tight whitespace-nowrap"
        >
          <span className="bg-primary text-primary-foreground grid size-7 place-items-center rounded-md text-sm font-black">
            E
          </span>
          Eisenhower Note
        </Link>
        <div className="flex flex-col gap-0.5 px-2 py-2">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} {...item} variant="sidebar" />
          ))}
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader userEmail={userEmail} />
        {notice && (
          <div
            role="alert"
            className="shrink-0 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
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
        <main className="flex min-h-0 flex-1 flex-col pb-16 lg:pb-0">
          {children}
        </main>
      </div>

      {/* Phone bottom tab bar */}
      <nav
        aria-label="Primary"
        className="bg-card fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.href} {...item} variant="tab" />
        ))}
      </nav>

      <TaskSheet />
      <SchedulePicker />
      <CommandPalette />
      <OfflineOverlay />
    </div>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
  exact,
  variant,
}: (typeof NAV_ITEMS)[number] & { variant: "sidebar" | "tab" }) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname.startsWith(href);

  if (variant === "tab") {
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "text-muted-foreground flex min-h-12 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors",
          active && "text-primary",
        )}
      >
        <Icon className="size-5" aria-hidden />
        {label}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "text-muted-foreground hover:bg-muted/60 hover:text-foreground flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
        active && "bg-primary/10 text-primary hover:bg-primary/10",
      )}
    >
      <Icon className="size-4" aria-hidden />
      {label}
    </Link>
  );
}

"use client";

import {
  MoonIcon,
  PlusIcon,
  RadarIcon,
  SearchIcon,
  SunIcon,
  ZapIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useSyncExternalStore, useTransition } from "react";

import { signOut } from "@/app/actions/auth";
import { NAV_ITEMS, useNavActive } from "@/components/nav/nav-items";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTasks } from "@/lib/hooks/use-tasks";
import { useUIStore } from "@/lib/store/ui";
import { triageQueue } from "@/lib/triage";
import { cn } from "@/lib/utils";

/** The enamel header band: wordmark, page tabs, search, triage, clock. */
export function AppHeader({ userEmail }: { userEmail: string | null }) {
  const requestQuickAddFocus = useUIStore((s) => s.requestQuickAddFocus);
  const setPaletteOpen = useUIStore((s) => s.setPaletteOpen);
  const [signingOut, startSignOut] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const { data: tasks } = useTasks();
  const inboxCount = triageQueue(tasks ?? []).length;
  // Dropdown content renders on open (client-only), so no hydration gate
  // is needed for the theme label.
  const { resolvedTheme, setTheme } = useTheme();

  const initial = (userEmail?.[0] ?? "?").toUpperCase();
  const shortcut = usePaletteShortcutLabel();

  // Capture lives on the matrix page — go there first when elsewhere.
  function onNewTask() {
    requestQuickAddFocus();
    if (pathname !== "/") router.push("/");
  }

  return (
    <header className="bg-band text-band-foreground shrink-0">
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-4 lg:px-5">
        <Link
          href="/"
          className="focus-visible:ring-band-foreground -ml-1 flex min-h-11 items-center gap-2.5 rounded-sm px-1 outline-none focus-visible:ring-2"
        >
          <BrandMark />
          <span className="font-condensed sr-only text-[15px] font-bold tracking-[0.03em] uppercase sm:not-sr-only">
            Eisenhower Note
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="ml-4 hidden h-full items-stretch lg:flex"
        >
          {NAV_ITEMS.map((item) => (
            <HeaderTab key={item.href} {...item} />
          ))}
        </nav>

        <div className="flex-1" />

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="text-band-muted hover:text-band-foreground focus-visible:ring-band-foreground hidden h-9 w-60 items-center gap-2 rounded-sm bg-white/[0.08] px-3 text-sm transition-colors outline-none hover:bg-white/[0.12] focus-visible:ring-2 md:flex"
        >
          <SearchIcon className="size-4" aria-hidden />
          <span>Search…</span>
          <kbd className="ml-auto font-sans text-[11px] tracking-wide tabular-nums">
            {shortcut}
          </kbd>
        </button>

        <button
          type="button"
          onClick={onNewTask}
          className="text-band-foreground focus-visible:ring-band-foreground flex min-h-9 items-center gap-1.5 rounded-sm border border-white/25 px-3 text-sm font-semibold transition-colors outline-none hover:border-white/50 hover:bg-white/[0.08] focus-visible:ring-2"
        >
          <PlusIcon className="size-4" aria-hidden />
          New task
        </button>

        {inboxCount > 0 && (
          <Link
            href="/triage"
            className="bg-signal text-signal-foreground focus-visible:ring-offset-band flex min-h-9 items-center gap-1.5 rounded-sm px-3 text-sm font-bold outline-none hover:brightness-105 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2"
          >
            <ZapIcon className="size-4" aria-hidden />
            Triage
            <span className="tabular-nums">{inboxCount}</span>
          </Link>
        )}

        <LiveClock />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label="Account menu"
              className="focus-visible:ring-band-foreground grid min-h-11 min-w-11 place-items-center rounded-sm outline-none focus-visible:ring-2"
            >
              <span className="grid size-8 place-items-center rounded-sm bg-white/[0.12] text-sm font-bold">
                {initial}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="text-muted-foreground truncate font-normal">
              {userEmail ?? "Not signed in"}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/dashboard">
                <RadarIcon data-icon="inline-start" />
                Dashboard
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
            >
              {resolvedTheme === "dark" ? (
                <SunIcon data-icon="inline-start" />
              ) : (
                <MoonIcon data-icon="inline-start" />
              )}
              {resolvedTheme === "dark" ? "Light theme" : "Dark theme"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={signingOut}
              onSelect={() => startSignOut(() => signOut())}
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function HeaderTab({
  href,
  label,
  exact,
}: {
  href: string;
  label: string;
  exact: boolean;
}) {
  const active = useNavActive(href, exact);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "text-band-muted hover:text-band-foreground focus-visible:ring-band-foreground font-condensed relative flex items-center px-3.5 text-[13px] font-semibold tracking-[0.04em] uppercase transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset",
        active &&
          "text-band-foreground after:bg-band-foreground after:absolute after:inset-x-3.5 after:bottom-0 after:h-[3px]",
      )}
    >
      {label}
    </Link>
  );
}

/** Four plates in matrix order — the product's shape as its mark. */
export function BrandMark() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="size-6 shrink-0"
      aria-hidden
      focusable="false"
    >
      <rect x="0" y="0" width="9" height="9" rx="1" fill="var(--q1)" />
      <rect x="11" y="0" width="9" height="9" rx="1" fill="var(--q2)" />
      <rect x="0" y="11" width="9" height="9" rx="1" fill="var(--q3)" />
      <rect x="11" y="11" width="9" height="9" rx="1" fill="var(--q4)" />
    </svg>
  );
}

// The palette opens with Cmd+K on a Mac and Ctrl+K everywhere else; show
// the one this machine uses. The server renders the common case.
const noopSubscribe = () => () => {};
function isMac() {
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}
function usePaletteShortcutLabel() {
  return useSyncExternalStore(
    noopSubscribe,
    () => (isMac() ? "⌘K" : "Ctrl K"),
    () => "Ctrl K",
  );
}

// Minute-resolution wall clock; the server renders nothing so hydration
// never disagrees with the client's time.
function subscribeMinute(onChange: () => void) {
  const id = window.setInterval(onChange, 15_000);
  return () => window.clearInterval(id);
}
function currentMinute() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function LiveClock() {
  const time = useSyncExternalStore(subscribeMinute, currentMinute, () => null);
  if (!time) return null;
  return (
    <time
      aria-label={`Current time ${time}`}
      className="text-band-foreground font-condensed hidden text-lg font-semibold tracking-wide tabular-nums sm:block"
    >
      {time}
    </time>
  );
}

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
import { useTransition } from "react";

import { leaveDemo, signOut } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTasks } from "@/lib/hooks/use-tasks";
import { ROUTES } from "@/lib/routes";
import { useUIStore } from "@/lib/store/ui";
import { triageQueue } from "@/lib/triage";
import { cn } from "@/lib/utils";
import { usePaletteShortcutLabel } from "@/components/command-palette/use-palette-shortcut-label";

import { NAV_ITEMS, useNavActive } from "./nav-items";
import { BrandMark } from "./brand-mark";
import { LiveClock } from "./live-clock";

/** The enamel header band: wordmark, page tabs, search, triage, clock. */
export function AppHeader({
  userEmail,
  isGuest = false,
}: {
  userEmail: string | null;
  isGuest?: boolean;
}) {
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

  const initial = isGuest ? "G" : (userEmail?.[0] ?? "?").toUpperCase();
  const shortcut = usePaletteShortcutLabel();

  // Capture lives on the matrix page — go there first when elsewhere.
  function onNewTask() {
    requestQuickAddFocus();
    if (pathname !== ROUTES.matrix) router.push(ROUTES.matrix);
  }

  return (
    <header className="bg-band text-band-foreground shrink-0">
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-4 lg:px-5">
        <Link
          href={ROUTES.matrix}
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

        {/* Below 360px (small phones) the header can't fit the label next
            to Triage: icon only, same accessible name. */}
        <Button
          variant="band-outline"
          size="band"
          onClick={onNewTask}
          className="max-[359px]:min-w-11 max-[359px]:px-0"
        >
          <PlusIcon aria-hidden />
          <span className="max-[359px]:sr-only">New task</span>
        </Button>

        {inboxCount > 0 && (
          <Button
            asChild
            variant="signal"
            size="band"
            className="focus-visible:ring-offset-band font-bold focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2"
          >
            <Link href="/triage">
              <ZapIcon aria-hidden />
              Triage
              <span className="tabular-nums">{inboxCount}</span>
            </Link>
          </Button>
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
              {isGuest ? "Guest demo" : (userEmail ?? "Not signed in")}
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
            {isGuest ? (
              <>
                <DropdownMenuItem
                  disabled={signingOut}
                  onSelect={() => startSignOut(() => leaveDemo("sign-up"))}
                >
                  Create an account
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={signingOut}
                  onSelect={() => startSignOut(() => leaveDemo("home"))}
                >
                  {signingOut ? "Leaving…" : "Leave demo"}
                </DropdownMenuItem>
              </>
            ) : (
              <DropdownMenuItem
                disabled={signingOut}
                onSelect={() => startSignOut(() => signOut())}
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </DropdownMenuItem>
            )}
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
        "text-band-muted hover:text-band-foreground focus-visible:ring-band-foreground caps relative flex items-center px-3.5 text-[13px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset",
        active &&
          "text-band-foreground after:bg-band-foreground after:absolute after:inset-x-3.5 after:bottom-0 after:h-[3px]",
      )}
    >
      {label}
    </Link>
  );
}

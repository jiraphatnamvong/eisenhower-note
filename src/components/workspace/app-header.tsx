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

import { signOut } from "@/app/actions/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
import { useUIStore } from "@/lib/store/ui";
import { triageQueue } from "@/lib/triage";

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

  // Capture lives on the matrix page — go there first when elsewhere.
  function onNewTask() {
    requestQuickAddFocus();
    if (pathname !== "/") router.push("/");
  }

  return (
    <header className="bg-card flex shrink-0 items-center gap-3 border-b px-4 py-2.5">
      {/* Brand mark — mobile only; the sidebar carries it on desktop. */}
      <Link
        href="/"
        className="flex items-center gap-2 text-lg font-bold tracking-tight lg:hidden"
      >
        <span className="bg-primary text-primary-foreground grid size-7 place-items-center rounded-md text-sm font-black">
          E
        </span>
        <span className="hidden sm:inline">Eisenhower Note</span>
      </Link>

      <Button size="sm" className="ml-2 min-h-9" onClick={onNewTask}>
        <PlusIcon data-icon="inline-start" />
        New task
      </Button>

      <div className="flex-1" />

      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className="bg-muted hover:text-foreground hidden h-8 w-56 items-center rounded-md px-3 text-sm text-zinc-600 transition-colors md:flex dark:text-zinc-400"
      >
        <SearchIcon className="size-3.5" />
        <span className="ml-2">Search…</span>
        <kbd className="border-border ml-auto rounded border px-1 text-[10px]">
          ⌘K
        </kbd>
      </button>

      {inboxCount > 0 && (
        <Button
          size="sm"
          variant="ghost"
          asChild
          className="min-h-9 bg-amber-100 text-amber-800 hover:bg-amber-200 hover:text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
        >
          <Link href="/triage">
            <ZapIcon data-icon="inline-start" />
            Triage
            <Badge className="rounded-full bg-amber-600 text-white dark:bg-amber-600">
              {inboxCount}
            </Badge>
          </Link>
        </Button>
      )}

      <Button
        size="sm"
        variant="ghost"
        asChild
        className="text-muted-foreground hover:text-foreground hidden min-h-9 sm:flex"
      >
        <Link href="/dashboard">
          <RadarIcon data-icon="inline-start" />
          Dashboard
        </Link>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            aria-label="Account menu"
            className="focus-visible:ring-ring min-h-11 min-w-11 rounded-full outline-none focus-visible:ring-2 sm:min-h-9 sm:min-w-9"
          >
            <Avatar>
              <AvatarFallback className="bg-primary/15 text-primary font-semibold">
                {initial}
              </AvatarFallback>
            </Avatar>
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
    </header>
  );
}

import { CalendarDaysIcon, LayoutGridIcon, RadarIcon } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";

import calendarPhoneDark from "../../../docs/screenshots/home/calendar-phone-dark.png";
import calendarPhone from "../../../docs/screenshots/home/calendar-phone.png";
import calendarDark from "../../../docs/screenshots/home/calendar-dark.png";
import calendar from "../../../docs/screenshots/home/calendar.png";
import dashboardPhoneDark from "../../../docs/screenshots/home/dashboard-phone-dark.png";
import dashboardPhone from "../../../docs/screenshots/home/dashboard-phone.png";
import dashboardDark from "../../../docs/screenshots/home/dashboard-dark.png";
import dashboard from "../../../docs/screenshots/home/dashboard.png";
import matrixPhoneDark from "../../../docs/screenshots/home/matrix-phone-dark.png";
import matrixPhone from "../../../docs/screenshots/home/matrix-phone.png";
import matrixDark from "../../../docs/screenshots/home/matrix-dark.png";
import matrix from "../../../docs/screenshots/home/matrix.png";

import { BrandMark } from "@/components/app-shell/brand-mark";
import { SupabaseNotice } from "@/components/app-shell/supabase-notice";
import { DemoButton } from "@/components/auth/demo-button";
import { BoardBand } from "@/components/board/board";
import { OutlinedPlate, QuadrantPlate } from "@/components/board/plate";
import { Button } from "@/components/ui/button";
import { GUEST_LIFETIME_DAYS } from "@/lib/demo";
import { SITE_AUTHOR, SITE_REPO_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

import { TodayBoard } from "./today-board";

/**
 * The public homepage, shown at "/" to signed-out visitors (src/proxy.ts
 * rewrites to /welcome). A station timetable for your day: the first
 * screen is a board of tasks with departure times, and everything below
 * stays in the app's own board language.
 */
export function HomeScreen({ configured }: { configured: boolean }) {
  return (
    <div className="bg-background text-foreground min-h-dvh">
      <header className="bg-band text-band-foreground">
        <div className="mx-auto flex h-14 max-w-[80rem] items-center gap-3 px-3 sm:px-5">
          <Link
            href="/"
            className="focus-visible:ring-band-foreground -ml-1 flex min-h-11 items-center gap-2.5 rounded-sm px-1 outline-none focus-visible:ring-2"
          >
            <BrandMark />
            <span className="font-condensed text-[15px] font-bold tracking-[0.03em] uppercase">
              Eisenhower Note
            </span>
          </Link>
          <div className="flex-1" />
          <Button
            asChild
            variant="band-outline"
            size="band"
            className="max-sm:min-h-11"
          >
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </header>

      {!configured && (
        <SupabaseNotice
          notice="not-configured"
          effect="The demo won’t open until then."
        />
      )}

      <main>
        {/* ── First viewport: the offer beside a board that shows it ── */}
        <section className="mx-auto grid max-w-[80rem] items-center gap-8 px-3 pt-8 pb-14 sm:px-5 sm:pt-12 lg:grid-cols-12 lg:gap-12 lg:pt-16 lg:pb-20">
          <div className="lg:col-span-5">
            <h1 className="font-condensed text-[2.75rem] leading-[1.02] font-bold tracking-[0.005em] text-balance sm:text-6xl lg:text-[4.25rem]">
              Decide what matters. Commit time to it.
            </h1>
            <p className="text-muted-foreground mt-5 max-w-[34rem] text-[17px] leading-relaxed text-pretty">
              Eisenhower Note sorts your tasks by urgent and important, then
              gives the ones that matter a time on your calendar. A task without
              a time is only a wish.
            </p>
            <div className="mt-7 flex flex-wrap items-start gap-3">
              <div className="flex flex-col gap-2">
                <DemoButton variant="default" className="px-5 text-[15px]" />
              </div>
              <Button
                asChild
                variant="outline"
                className="min-h-11 px-5 text-[15px] font-semibold"
              >
                <Link href="/login?mode=sign-up">Create an account</Link>
              </Button>
            </div>
            <p className="text-muted-foreground mt-4 text-[13px]">
              The demo needs no sign-up. It’s private to you and deleted after{" "}
              {GUEST_LIFETIME_DAYS} days.
            </p>
          </div>
          <div className="lg:col-span-7">
            <TodayBoard />
          </div>
        </section>

        {/* ── The four quadrants ── */}
        <section
          aria-labelledby="quadrants-heading"
          className="bg-card border-y"
        >
          <div className="mx-auto max-w-[80rem] px-3 py-14 sm:px-5 lg:py-20">
            <SectionHeading id="quadrants-heading">
              Four boards. One question each.
            </SectionHeading>
            <p className="text-muted-foreground mt-3 max-w-[40rem] text-[17px] leading-relaxed text-pretty">
              Is it urgent? Is it important? New tasks wait in the Inbox until
              you sort them onto one of four boards: drag them, tap them on a
              phone, or press 1–4.
            </p>
            <ul className="bg-border mt-8 grid gap-px overflow-hidden rounded-[4px] border sm:grid-cols-2">
              {QUADRANT_STORY.map((q) => (
                <li key={q.id} className="bg-card flex gap-4 p-5 sm:p-6">
                  <QuadrantPlate quadrant={q.id} size="lg" />
                  <div className="min-w-0">
                    <h3 className="caps text-lg leading-8 font-bold">
                      {q.name}
                      <span className="text-muted-foreground ml-2 text-[13px] font-semibold">
                        {q.hint}
                      </span>
                    </h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-pretty">
                      {q.body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── The real app ── */}
        <section
          aria-labelledby="screens-heading"
          className="mx-auto max-w-[80rem] px-3 py-14 sm:px-5 lg:py-20"
        >
          <SectionHeading id="screens-heading">
            Then see your week take shape.
          </SectionHeading>
          <p className="text-muted-foreground mt-3 max-w-[40rem] text-[17px] leading-relaxed text-pretty">
            Every slot you give a task lands on a day, week and month calendar
            next to its deadline. The dashboard shows what slipped, what’s due,
            and what’s on today.
          </p>
          <div className="mt-8 grid gap-4 sm:gap-5">
            <Screen
              title="Matrix"
              hint="sort, then schedule"
              icon={<LayoutGridIcon className="size-4" aria-hidden />}
              shots={SHOTS.matrix}
              alt="The matrix: an inbox, routines and the four quadrants, each task with its time slot"
            />
            <Screen
              title="Calendar"
              hint="day · week · month"
              icon={<CalendarDaysIcon className="size-4" aria-hidden />}
              shots={SHOTS.calendar}
              alt="The calendar's week view: each day's slots on top, today's timeline below"
            />
            <Screen
              title="Dashboard"
              hint="what needs you now"
              icon={<RadarIcon className="size-4" aria-hidden />}
              shots={SHOTS.dashboard}
              alt="The dashboard: due and overdue tasks by day, and today's slots and routines"
            />
          </div>
        </section>

        {/* ── Everything else, as a timetable ── */}
        <section aria-labelledby="more-heading" className="bg-card border-y">
          <div className="mx-auto grid max-w-[80rem] items-start gap-x-12 gap-y-8 px-3 py-14 sm:px-5 lg:grid-cols-12 lg:py-20">
            <SectionHeading id="more-heading" className="lg:col-span-4">
              Everything in one calm place.
            </SectionHeading>
            <dl className="divide-border divide-y border-y lg:col-span-8">
              {MORE.map((item) => (
                <div
                  key={item.term}
                  className="grid gap-1 py-3.5 sm:grid-cols-[9rem_1fr] sm:gap-4"
                >
                  <dt className="caps pt-0.5 text-[13px] font-bold">
                    {item.term}
                  </dt>
                  <dd className="text-[15px] leading-relaxed text-pretty">
                    {item.body}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ── Close ── */}
        <section
          aria-labelledby="close-heading"
          className="bg-band text-band-foreground"
        >
          <div className="mx-auto flex max-w-[80rem] flex-col gap-6 px-3 py-14 sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:py-16">
            <div>
              <h2
                id="close-heading"
                className="font-condensed text-4xl leading-tight font-bold text-balance sm:text-5xl"
              >
                Your next task deserves a time.
              </h2>
              <p className="text-band-muted mt-2 text-[15px]">
                Open the demo and give it one. No sign-up needed.
              </p>
            </div>
            <div className="flex flex-wrap items-start gap-3">
              <div className="[&_[role=alert]]:text-band-foreground flex flex-col gap-2">
                <DemoButton
                  variant="default"
                  className="bg-band-foreground text-band hover:bg-band-foreground/90 focus-visible:ring-band-foreground focus-visible:ring-offset-band px-5 text-[15px] focus-visible:ring-2 focus-visible:ring-offset-2"
                />
              </div>
              <Button
                asChild
                variant="band-outline"
                className="min-h-11 px-5 text-[15px]"
              >
                <Link href="/login?mode=sign-up">Create an account</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="text-muted-foreground mx-auto flex max-w-[80rem] flex-wrap items-center gap-x-2 gap-y-1 px-3 py-6 text-[13px] sm:px-5">
        <span>
          Built by{" "}
          <a href={SITE_AUTHOR.url} className={FOOTER_LINK}>
            {SITE_AUTHOR.name}
          </a>
        </span>
        <span aria-hidden>·</span>
        <a href={SITE_REPO_URL} className={FOOTER_LINK}>
          Source code on GitHub
        </a>
        <span aria-hidden>·</span>
        <span>MIT license</span>
      </footer>
    </div>
  );
}

const FOOTER_LINK =
  "text-foreground font-semibold underline-offset-4 hover:underline focus-visible:ring-ring rounded-[2px] outline-none focus-visible:ring-2 inline-flex max-sm:min-h-11 items-center";

const QUADRANT_STORY = [
  {
    id: 1 as const,
    name: "Do",
    hint: "urgent + important",
    body: "Do it today. If this board gets long, it warns you.",
  },
  {
    id: 2 as const,
    name: "Schedule",
    hint: "important, not urgent",
    body: "Give it a time before it turns urgent. Real progress lives here.",
  },
  {
    id: 3 as const,
    name: "Delegate",
    hint: "urgent, not important",
    body: "Hand it off, or keep it short.",
  },
  {
    id: 4 as const,
    name: "Delete",
    hint: "neither",
    body: "Let it go. Deleting one earns a burst of confetti.",
  },
];

const MORE = [
  {
    term: "Routines",
    body: "Daily or weekly habits, ticked off once a day.",
  },
  {
    term: "Notes",
    body: "Markdown notes with checklists on every task, plus a Notes page.",
  },
  {
    term: "Search",
    body: "Find any task or note with Ctrl K (⌘K on a Mac).",
  },
  {
    term: "Every device",
    body: "Change something on your phone and see it on your laptop within seconds.",
  },
  {
    term: "Keyboard",
    body: "Every step works without a mouse, drag-and-drop included.",
  },
  {
    term: "Your data",
    body: "Export it any time as JSON, Markdown or a calendar file (.ics).",
  },
];

function SectionHeading({
  id,
  className,
  children,
}: {
  id: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h2
      id={id}
      className={cn(
        "font-condensed text-[2rem] leading-tight font-bold text-balance sm:text-[2.5rem]",
        className,
      )}
    >
      {children}
    </h2>
  );
}

/** Made by `npm run screenshots`: each page below its header, so the
 *  homepage's band is the only one. Desktop and phone, light and dark. */
type Shots = Record<"light" | "dark" | "phone" | "phoneDark", StaticImageData>;

const SHOTS: Record<"matrix" | "calendar" | "dashboard", Shots> = {
  matrix: {
    light: matrix,
    dark: matrixDark,
    phone: matrixPhone,
    phoneDark: matrixPhoneDark,
  },
  calendar: {
    light: calendar,
    dark: calendarDark,
    phone: calendarPhone,
    phoneDark: calendarPhoneDark,
  },
  dashboard: {
    light: dashboard,
    dark: dashboardDark,
    phone: dashboardPhone,
    phoneDark: dashboardPhoneDark,
  },
};

/** A real page of the app framed as a board: enamel band over the capture.
 *  Phones get a phone-width capture, so the text stays readable; only the
 *  one matching the screen and theme is shown (and, being lazy, loaded). */
function Screen({
  title,
  hint,
  icon,
  shots,
  alt,
  desktopClass = "h-auto",
}: {
  title: string;
  hint: string;
  icon: React.ReactNode;
  shots: Shots;
  alt: string;
  desktopClass?: string;
}) {
  const desktop = cn("w-full", desktopClass);
  const desktopSizes = "(min-width: 80rem) 78rem, 100vw";
  return (
    <figure className="bg-card overflow-hidden rounded-[4px] border">
      <BoardBand
        plate={<OutlinedPlate>{icon}</OutlinedPlate>}
        title={title}
        titleAs="h3"
        hint={hint}
      />
      <Image
        src={shots.light}
        alt={alt}
        sizes={desktopSizes}
        quality={90}
        placeholder="blur"
        className={cn(desktop, "hidden sm:block sm:dark:hidden")}
      />
      <Image
        src={shots.dark}
        alt={alt}
        sizes={desktopSizes}
        quality={90}
        placeholder="blur"
        className={cn(desktop, "hidden sm:dark:block")}
      />
      <Image
        src={shots.phone}
        alt={alt}
        sizes="100vw"
        quality={90}
        placeholder="blur"
        className="hidden h-auto w-full max-sm:block max-sm:dark:hidden"
      />
      <Image
        src={shots.phoneDark}
        alt={alt}
        sizes="100vw"
        quality={90}
        placeholder="blur"
        className="hidden h-auto w-full max-sm:dark:block"
      />
    </figure>
  );
}

#!/usr/bin/env node
// Take the README screenshots with a made-up demo account and demo tasks on
// the LOCAL Supabase. It never touches a hosted project and no real data.
//
//   npm run db:start                     local Supabase (Docker)
//   npm run build && npm run start       the app on http://localhost:3000
//   npm run screenshots                  writes docs/screenshots/*.png
//
// docs/screenshots/home/ holds the homepage's copies: the page below the
// app header (the homepage frames each in its own band), light and dark,
// desktop and phone.
//
// Each run deletes and recreates demo@example.com (its data goes with it),
// with a fresh random password that is never printed or stored.

import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";

import nextEnv from "@next/env";
import { chromium, devices } from "@playwright/test";

import { isLocalSupabaseUrl } from "../src/lib/supabase/config.ts";

const root = path.resolve(import.meta.dirname, "..");
nextEnv.loadEnvConfig(root);

const APP = "http://localhost:3000";
const OUT = path.join(root, "docs", "screenshots");
const EMAIL = "demo@example.com";
const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

if (!isLocalSupabaseUrl(SUPABASE)) {
  fail(
    `NEXT_PUBLIC_SUPABASE_URL is ${SUPABASE || "unset"}, not the local Supabase. Refusing.`,
  );
}

// The local stack's admin key, straight from the CLI (never from .env.local).
const status = execSync("npx supabase status -o env", { cwd: root }).toString();
const SERVICE = status.match(/^SERVICE_ROLE_KEY="?([^"\r\n]+)/m)?.[1];
if (!SERVICE)
  fail("Could not read the local service key. Is `npm run db:start` running?");

async function api(
  pathname,
  { method = "GET", key = ANON, token, body, prefer } = {},
) {
  const res = await fetch(`${SUPABASE}${pathname}`, {
    method,
    headers: {
      apikey: key,
      authorization: `Bearer ${token ?? key}`,
      "content-type": "application/json",
      ...(prefer ? { prefer } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) fail(`${method} ${pathname}: ${res.status} ${await res.text()}`);
  const text = await res.text(); // inserts without return=representation send no body
  return text ? JSON.parse(text) : null;
}

// ── Demo account ──────────────────────────────────────────────────────────
const { users } = await api("/auth/v1/admin/users?per_page=1000", {
  key: SERVICE,
});
for (const user of users.filter((u) => u.email === EMAIL)) {
  await api(`/auth/v1/admin/users/${user.id}`, {
    method: "DELETE",
    key: SERVICE,
  });
}
const password = randomBytes(18).toString("base64url");
await api("/auth/v1/admin/users", {
  method: "POST",
  key: SERVICE,
  body: { email: EMAIL, password, email_confirm: true },
});
const { access_token: token } = await api(
  "/auth/v1/token?grant_type=password",
  {
    method: "POST",
    body: { email: EMAIL, password },
  },
);

// ── Demo data (made up), dated around today in local time ─────────────────
const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const day = (offset) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
// The calendar's week starts on Monday.
const monday = (now.getDay() + 6) % 7; // days since Monday
const at = (weekday, hour, minute = 0) =>
  new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - monday + weekday,
    hour,
    minute,
  ).toISOString();

const taskRows = [
  {
    key: "lab",
    title: "Submit physics lab report",
    quadrant: 1,
    deadline: day(0),
    est_minutes: 60,
    position: 1,
  },
  {
    key: "bug",
    title: "Fix sign-up bug before demo",
    quadrant: 1,
    status: "in_progress",
    deadline: day(1),
    est_minutes: 45,
    position: 2,
  },
  {
    key: "midterm",
    title: "Study for algorithms midterm",
    quadrant: 2,
    deadline: day(5),
    est_minutes: 120,
    position: 1,
  },
  {
    key: "plan",
    title: "Plan next week",
    quadrant: 2,
    est_minutes: 30,
    position: 2,
  },
  {
    key: "read",
    title: "Read chapter 5: networking",
    quadrant: 2,
    est_minutes: 50,
    position: 3,
  },
  {
    key: "club",
    title: "Reply to club emails",
    quadrant: 3,
    deadline: day(1),
    est_minutes: 15,
    position: 1,
  },
  { key: "room", title: "Book a meeting room", quadrant: 3, position: 2 },
  { key: "icons", title: "Reorganise desktop icons", quadrant: 4, position: 1 },
  { key: "ink", title: "Buy printer ink", quadrant: 0, position: 1 },
  { key: "bike", title: "Get bike tyre fixed", quadrant: 0, position: 2 },
  {
    key: "run",
    title: "Morning run",
    quadrant: 2,
    repeats: "daily",
    est_minutes: 30,
    position: 4,
  },
  {
    key: "cards",
    title: "Review flashcards",
    quadrant: 2,
    repeats: "daily",
    est_minutes: 15,
    position: 5,
  },
];
const created = await api("/rest/v1/tasks", {
  method: "POST",
  token,
  prefer: "return=representation",
  // PostgREST bulk inserts need the same keys on every row.
  body: taskRows.map((row) => ({
    status: "open",
    deadline: null,
    est_minutes: null,
    repeats: "none",
    ...row,
    key: undefined, // our own label, not a column (JSON drops undefined)
  })),
});
const idByTitle = Object.fromEntries(created.map((t) => [t.title, t.id]));
const id = Object.fromEntries(
  taskRows.map((row) => [row.key, idByTitle[row.title]]),
);

await api("/rest/v1/scheduled_blocks", {
  method: "POST",
  token,
  body: [
    {
      task_id: id.run,
      start_at: at(0, 7),
      end_at: at(0, 7, 30),
      recurrence: "daily",
    },
    { task_id: id.midterm, start_at: at(1, 9), end_at: at(1, 11) },
    { task_id: id.midterm, start_at: at(3, 13), end_at: at(3, 15) },
    { task_id: id.read, start_at: at(2, 10), end_at: at(2, 11) },
    { task_id: id.bug, start_at: at(4, 14), end_at: at(4, 15, 30) },
    { task_id: id.lab, start_at: at(monday, 16), end_at: at(monday, 17) },
    { task_id: id.plan, start_at: at(monday, 19), end_at: at(monday, 19, 30) },
  ].map((block) => ({ recurrence: "none", ...block })),
});
await api("/rest/v1/task_completions", {
  method: "POST",
  token,
  body: [{ task_id: id.cards, occurrence_date: day(0) }],
});
await api("/rest/v1/notes", {
  method: "POST",
  token,
  body: [
    {
      title: "Midterm topics",
      // The editor is a plain textarea, so no Markdown syntax here.
      content_md: [
        "Algorithms midterm, Friday 9:00",
        "",
        "- Sorting: merge sort, quicksort, heaps",
        "- Graphs: BFS, DFS, Dijkstra",
        "- Dynamic programming: knapsack, LIS",
        "",
        "Practise two past papers before Friday.",
      ].join("\n"),
    },
  ],
});

// ── Screenshots ───────────────────────────────────────────────────────────
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();

/** The page area under the header: <main> from its top down to its last
 *  visible content, at most `maxHeight` tall. A cut ends on a seam, after a
 *  whole board or row, never through one. */
async function mainArea(page, maxHeight) {
  const { top, height, width } = await page.evaluate((maxHeight) => {
    const main = document.querySelector("main");
    const top = main.getBoundingClientRect().top + window.scrollY;
    const bottomOf = (el) => el.getBoundingClientRect().bottom + window.scrollY;
    let bottom = top;
    // Leaves only: grid cells and scroll panes stretch to fill the screen.
    for (const el of main.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (el.children.length === 0 && r.width > 0 && r.height > 0)
        bottom = Math.max(bottom, bottomOf(el));
    }
    const margin = 16;
    if (bottom + margin - top <= maxHeight)
      return {
        top,
        height: Math.ceil(bottom - top) + margin,
        width: innerWidth,
      };
    // Too tall: end at the lowest board, row or list item that fits.
    let seam = top;
    for (const el of main.querySelectorAll("section, li, .divide-y > *")) {
      const b = bottomOf(el);
      if (
        el.getBoundingClientRect().height > 0 &&
        b + margin - top <= maxHeight
      )
        seam = Math.max(seam, b);
    }
    const end = seam > top ? seam + margin : top + maxHeight;
    return { top, height: Math.ceil(end - top), width: innerWidth };
  }, maxHeight);
  return { x: 0, y: top, width, height };
}

/** The calendar's timeline opens scrolled to now, which can cut a slot in
 *  half: scroll it so the first slot starts with its title in view. */
async function showFirstSlot(page) {
  await page.evaluate(() => {
    const main = document.querySelector("main");
    for (const pane of main.querySelectorAll("*")) {
      const style = getComputedStyle(pane);
      if (!/(auto|scroll)/.test(style.overflowY)) continue;
      if (pane.scrollHeight <= pane.clientHeight + 1) continue;
      const paneTop = pane.getBoundingClientRect().top;
      let first = Infinity;
      for (const el of pane.querySelectorAll("*")) {
        if (el.children.length) continue;
        if (!/^\d{1,2}:\d\d–\d{1,2}:\d\d$/.test(el.textContent.trim()))
          continue;
        first = Math.min(first, el.getBoundingClientRect().top - paneTop);
      }
      if (first < Infinity) pane.scrollTop += first - 56;
    }
  });
}

async function shoot(name, options, route, ready, crop) {
  const context = await browser.newContext({
    colorScheme: "light",
    ...options,
  });
  const page = await context.newPage();
  await page.goto(`${APP}/login`);
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${APP}/matrix`);
  if (route !== "/matrix") await page.goto(`${APP}${route}`);
  await ready(page);
  await page.waitForTimeout(500); // let transitions settle
  await page.screenshot({
    path: path.join(OUT, `${name}.png`),
    ...(crop && { clip: await mainArea(page, crop) }),
  });
  console.log(`✓ docs/screenshots/${name}.png`);
  await context.close();
}

const desktop = {
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
};
const text = (value) => (page) => page.getByText(value).first().waitFor();

await shoot("matrix", desktop, "/matrix", text("Study for algorithms midterm"));
await shoot(
  "calendar",
  desktop,
  "/calendar",
  text("Study for algorithms midterm"),
);
await shoot(
  "dashboard",
  desktop,
  "/dashboard",
  text("Submit physics lab report"),
);
await shoot(
  "matrix-dark",
  { ...desktop, colorScheme: "dark" },
  "/matrix",
  text("Study for algorithms midterm"),
);
// newContext() rejects the preset's defaultBrowserType.
const pixel7 = { ...devices["Pixel 7"], defaultBrowserType: undefined };
await shoot(
  "mobile",
  { ...pixel7, viewport: { width: 390, height: 844 } },
  "/matrix",
  text("Submit physics lab report"),
);

// The homepage's copies, cropped below the header.
mkdirSync(path.join(OUT, "home"), { recursive: true });
const phone = {
  ...pixel7,
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3, // most phones are 3x screens
};
const pages = [
  ["matrix", "/matrix", "Study for algorithms midterm"],
  ["calendar", "/calendar", "Study for algorithms midterm"],
  ["dashboard", "/dashboard", "Submit physics lab report"],
];
for (const colorScheme of ["light", "dark"]) {
  const suffix = colorScheme === "dark" ? "-dark" : "";
  for (const [name, route, waitFor] of pages) {
    const ready = async (page) => {
      await text(waitFor)(page);
      if (route === "/calendar") await showFirstSlot(page);
    };
    await shoot(
      `home/${name}${suffix}`,
      // 2x: the homepage shows these up to 78rem wide on high-DPI screens.
      { ...desktop, deviceScaleFactor: 2, colorScheme },
      route,
      ready,
      760,
    );
    await shoot(
      `home/${name}-phone${suffix}`,
      { ...phone, colorScheme },
      route,
      ready,
      560,
    );
  }
}

await browser.close();

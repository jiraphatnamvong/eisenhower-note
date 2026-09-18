/* eslint-disable react-hooks/rules-of-hooks -- Playwright fixtures misuse-detect `use` */
import { loadEnvConfig } from "@next/env";
import { test as base, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

loadEnvConfig(process.cwd());

export const SUPABASE_READY =
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
  !process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("placeholder");

export const E2E_PASSWORD = "e2e-test-password-123";
export const workerEmail = (i: number) => `e2e-worker-${i}@example.com`;

const AUTH_DIR = path.join(__dirname, ".auth");

/**
 * Supabase rate-limits sign-ups (~30/5min/IP), so one account per parallel
 * worker is created once (or signed into on later runs) and reused via
 * storageState. Tests get a clean slate via wipeUserData() instead.
 */
async function signInOrSignUp(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  try {
    await page.waitForURL(/\/$/, { timeout: 8_000 });
    return; // worker account already exists
  } catch {
    // fall through to sign-up
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    await page.getByRole("button", { name: "Sign up" }).click();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();
    try {
      await page.waitForURL(/\/$/, { timeout: 15_000 });
      return;
    } catch {
      // Possibly rate-limited — wait and retry.
      await page.waitForTimeout(30_000);
    }
  }
  throw new Error(`Could not sign up e2e worker account ${email}`);
}

export const test = base.extend<
  { persistAuth: void },
  { workerStorageState: string }
>({
  storageState: async ({ workerStorageState }, use) => {
    await use(workerStorageState);
  },
  workerStorageState: [
    async ({ browser }, use, testInfo) => {
      const id = testInfo.parallelIndex;
      const file = path.join(AUTH_DIR, `worker-${id}.json`);
      if (!fs.existsSync(file)) {
        fs.mkdirSync(AUTH_DIR, { recursive: true });
        const context = await browser.newContext({
          baseURL: "http://localhost:3000",
        });
        const page = await context.newPage();
        await signInOrSignUp(page, workerEmail(id));
        await context.storageState({ path: file });
        await context.close();
      }
      await use(file);
    },
    { scope: "worker", auto: true },
  ],
  // Supabase rotates refresh tokens on every session refresh — persist the
  // freshest cookies back to the worker file so the next test's context
  // doesn't load a dead session.
  persistAuth: [
    async ({ context }, use, testInfo) => {
      await use();
      const file = path.join(AUTH_DIR, `worker-${testInfo.parallelIndex}.json`);
      await context.storageState({ path: file });
    },
    { scope: "test", auto: true },
  ],
});

export { expect };

interface StoredSession {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  [key: string]: unknown;
}

function decodeSessionCookie(cookies: { name: string; value: string }[]) {
  const chunks = cookies
    .filter((c) => /^sb-.+-auth-token(\.\d+)?$/.test(c.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (chunks.length === 0) return null;
  const joined = chunks.map((c) => c.value).join("");
  const candidates = new Set<string>([joined]);
  try {
    candidates.add(decodeURIComponent(joined));
  } catch {
    // not URL-encoded
  }
  for (const candidate of candidates) {
    try {
      const json = candidate.startsWith("base64-")
        ? Buffer.from(candidate.slice(7), "base64url").toString("utf8")
        : candidate;
      const session = JSON.parse(json) as StoredSession;
      if (session.access_token) return { session, cookieName: chunks[0].name };
    } catch {
      // try next candidate
    }
  }
  return null;
}

/**
 * Refresh the session via the token endpoint (not rate-limited like password
 * sign-in) when the stored access token is expired or near expiry.
 */
async function ensureFreshSession(page: Page) {
  const context = page.context();
  const found = decodeSessionCookie(
    await context.cookies("http://localhost:3000"),
  );
  if (!found) return; // no session — caller handles the login fallback

  const { session, cookieName } = found;
  const expiresAt =
    session.expires_at ??
    (
      JSON.parse(
        Buffer.from(session.access_token.split(".")[1], "base64url").toString(),
      ) as { exp: number }
    ).exp;
  if (expiresAt * 1000 > Date.now() + 60_000) return; // still fresh

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const res = await context.request.post(
    `${url}/auth/v1/token?grant_type=refresh_token`,
    { headers: { apikey }, data: { refresh_token: session.refresh_token } },
  );
  if (!res.ok()) return; // refresh failed — caller handles the login fallback

  const refreshed = (await res.json()) as Record<string, unknown>;
  const next = { ...session, ...refreshed } as StoredSession;
  await context.addCookies([
    {
      name: cookieName,
      value: `base64-${Buffer.from(JSON.stringify(next)).toString("base64url")}`,
      domain: "localhost",
      path: "/",
    },
  ]);
}

/** Decode the @supabase/ssr session cookie into an access token. */
async function accessToken(page: Page): Promise<string> {
  const found = decodeSessionCookie(
    await page.context().cookies("http://localhost:3000"),
  );
  if (!found) throw new Error("no access token in session cookie");
  return found.session.access_token;
}

/**
 * Delete every task of the signed-in worker account (blocks and completions
 * cascade via FK). RLS scopes the delete to the user's own rows. Notes are
 * wiped too; tolerated missing while migration 0004 is unpushed.
 */
export async function wipeUserData(page: Page) {
  const token = await accessToken(page);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const apikey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const headers = { apikey, authorization: `Bearer ${token}` };
  const res = await page.request.delete(`${url}/rest/v1/tasks?id=not.is.null`, {
    headers,
  });
  if (!res.ok()) {
    throw new Error(`wipe failed: ${res.status()} ${await res.text()}`);
  }
  const notesRes = await page.request.delete(
    `${url}/rest/v1/notes?id=not.is.null`,
    { headers },
  );
  if (!notesRes.ok()) {
    console.warn(`notes wipe skipped: ${notesRes.status()} (0004 pushed?)`);
  }
}

/** Clean slate + land on the workspace. */
export async function signInAndWipe(page: Page) {
  // Refresh via the token endpoint if the stored JWT is near expiry, then
  // navigate (the proxy also refreshes cookies as a second layer).
  await ensureFreshSession(page);
  await page.goto("/");
  if (page.url().includes("/login")) {
    // Stored session is fully dead — log the worker account in again.
    const id = Number(process.env.TEST_WORKER_INDEX ?? 0);
    await page.getByLabel("Email").fill(workerEmail(id));
    await page.getByLabel("Password").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(/\/$/, { timeout: 10_000 });
  }
  await wipeUserData(page);
  await page.reload();
}

export async function addTask(page: Page, title: string) {
  await page.getByLabel("Add a task to inbox").fill(title);
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: `Drag "${title}"` }),
  ).toBeVisible({ timeout: 15_000 });
}

/** Schedule a task via the picker dialog (the universal timeboxing path). */
export async function scheduleViaPicker(
  page: Page,
  title: string,
  {
    date,
    start = "10:00",
    end,
  }: { date?: string; start?: string; end?: string } = {},
) {
  // Default end: one hour after start.
  const endTime =
    end ??
    `${String(Number(start.split(":")[0]) + 1).padStart(2, "0")}:${start.split(":")[1]}`;
  await page.getByRole("button", { name: `Schedule "${title}"` }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  if (date) await dialog.getByLabel("Date").fill(date);
  await dialog.getByLabel("Start").fill(start);
  await dialog.getByLabel("End").fill(endTime);
  await dialog.getByRole("button", { name: "Save" }).click();
  // Saving navigates to the calendar page showing the new block.
  await expect(page).toHaveURL(/\/calendar/);
}

/** Dashboard lives in the sidebar on desktop and the bottom tabs on mobile. */
export async function goToDashboard(page: Page) {
  await page
    .getByRole("link", { name: "Dashboard", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/\/dashboard/);
}

# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: calendar.spec.ts >> calendar (M3) >> deadline tasks appear as markers (FR-C3)
- Location: e2e/calendar.spec.ts:102:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('button', { name: 'Drag "File overdue report"' })
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('button', { name: 'Drag "File overdue report"' }) with timeout 15000ms
  - waiting for getByRole('button', { name: 'Drag "File overdue report"' })

```

```yaml
- banner:
  - text: E Eisenhower Note
  - button "New task"
  - button "Search… ⌘K"
  - link "Triage 1":
    - /url: /triage
  - link "Review":
    - /url: /review
  - button "Account menu": E
- main:
  - region "Matrix":
    - heading "Inbox" [level=2]
    - text: "1"
    - textbox "Add a task to inbox":
      - /placeholder: + Add a task… (Enter)
    - checkbox "Mark \"Submit tax documents\" done"
    - button "Submit tax documents deadline today"
    - button "Drag \"Submit tax documents\""
    - 'region "Quadrant 1: Do"':
      - heading "1 · Do" [level=3]
      - text: urgent + important 0
      - paragraph: Urgent + important. Breathe — nothing on fire.
    - 'region "Quadrant 2: Schedule"':
      - heading "2 · Schedule" [level=3]
      - text: important, not urgent 0
      - paragraph: Important, not urgent — drag tasks here to protect focus time.
    - 'region "Quadrant 3: Delegate"':
      - heading "3 · Delegate" [level=3]
      - text: urgent, not important 0
      - paragraph: Urgent but not yours? Park it here to delegate.
    - 'region "Quadrant 4: Delete"':
      - heading "4 · Delete" [level=3]
      - text: neither 0
      - paragraph: Neither urgent nor important. Deleting here is a win.
  - region "Calendar":
    - heading "Week 36 · Aug 31–Sep 6, 2026" [level=2]
    - button "Previous"
    - button "Today" [disabled]
    - button "Next"
    - radiogroup:
      - radio "Day view": Day
      - radio "Week view" [checked]: Week
      - radio "Month view": Month
    - text: "Mon 31 Tue 1 Wed 2 Thu 3 Fri 4 Sat 5 Sun 6 all-day deadline: Submit tax documents"
    - region "Time grid": 6:00 7:00 8:00 9:00 10:00 11:00 12:00 13:00 14:00 15:00 16:00 17:00 18:00 19:00 20:00 21:00
- heading "Command Palette" [level=2]
- paragraph: Search for a command to run...
- status
- region "Notifications alt+T"
- alert
```

# Test source

```ts
  113 |         ? Buffer.from(candidate.slice(7), "base64url").toString("utf8")
  114 |         : candidate;
  115 |       const session = JSON.parse(json) as StoredSession;
  116 |       if (session.access_token) return { session, cookieName: chunks[0].name };
  117 |     } catch {
  118 |       // try next candidate
  119 |     }
  120 |   }
  121 |   return null;
  122 | }
  123 | 
  124 | /**
  125 |  * Refresh the session via the token endpoint (not rate-limited like password
  126 |  * sign-in) when the stored access token is expired or near expiry.
  127 |  */
  128 | async function ensureFreshSession(page: Page) {
  129 |   const context = page.context();
  130 |   const found = decodeSessionCookie(
  131 |     await context.cookies("http://localhost:3000"),
  132 |   );
  133 |   if (!found) return; // no session — caller handles the login fallback
  134 | 
  135 |   const { session, cookieName } = found;
  136 |   const expiresAt =
  137 |     session.expires_at ??
  138 |     (JSON.parse(
  139 |       Buffer.from(session.access_token.split(".")[1], "base64url").toString(),
  140 |     ) as { exp: number }).exp;
  141 |   if (expiresAt * 1000 > Date.now() + 60_000) return; // still fresh
  142 | 
  143 |   const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  144 |   const apikey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  145 |   const res = await context.request.post(
  146 |     `${url}/auth/v1/token?grant_type=refresh_token`,
  147 |     { headers: { apikey }, data: { refresh_token: session.refresh_token } },
  148 |   );
  149 |   if (!res.ok()) return; // refresh failed — caller handles the login fallback
  150 | 
  151 |   const refreshed = (await res.json()) as Record<string, unknown>;
  152 |   const next = { ...session, ...refreshed } as StoredSession;
  153 |   await context.addCookies([
  154 |     {
  155 |       name: cookieName,
  156 |       value: `base64-${Buffer.from(JSON.stringify(next)).toString("base64url")}`,
  157 |       domain: "localhost",
  158 |       path: "/",
  159 |     },
  160 |   ]);
  161 | }
  162 | 
  163 | /** Decode the @supabase/ssr session cookie into an access token. */
  164 | async function accessToken(page: Page): Promise<string> {
  165 |   const found = decodeSessionCookie(
  166 |     await page.context().cookies("http://localhost:3000"),
  167 |   );
  168 |   if (!found) throw new Error("no access token in session cookie");
  169 |   return found.session.access_token;
  170 | }
  171 | 
  172 | /**
  173 |  * Delete every task of the signed-in worker account (blocks and completions
  174 |  * cascade via FK). RLS scopes the delete to the user's own rows.
  175 |  */
  176 | export async function wipeUserData(page: Page) {
  177 |   const token = await accessToken(page);
  178 |   const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  179 |   const apikey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  180 |   const headers = { apikey, authorization: `Bearer ${token}` };
  181 |   const res = await page.request.delete(
  182 |     `${url}/rest/v1/tasks?id=not.is.null`,
  183 |     { headers },
  184 |   );
  185 |   if (!res.ok()) {
  186 |     throw new Error(`wipe failed: ${res.status()} ${await res.text()}`);
  187 |   }
  188 | }
  189 | 
  190 | /** Clean slate + land on the workspace. */
  191 | export async function signInAndWipe(page: Page) {
  192 |   // Refresh via the token endpoint if the stored JWT is near expiry, then
  193 |   // navigate (the proxy also refreshes cookies as a second layer).
  194 |   await ensureFreshSession(page);
  195 |   await page.goto("/");
  196 |   if (page.url().includes("/login")) {
  197 |     // Stored session is fully dead — log the worker account in again.
  198 |     const id = Number(process.env.TEST_WORKER_INDEX ?? 0);
  199 |     await page.getByLabel("Email").fill(workerEmail(id));
  200 |     await page.getByLabel("Password").fill(E2E_PASSWORD);
  201 |     await page.getByRole("button", { name: "Sign in", exact: true }).click();
  202 |     await page.waitForURL(/\/$/, { timeout: 10_000 });
  203 |   }
  204 |   await wipeUserData(page);
  205 |   await page.reload();
  206 | }
  207 | 
  208 | export async function addTask(page: Page, title: string) {
  209 |   await page.getByLabel("Add a task to inbox").fill(title);
  210 |   await page.keyboard.press("Enter");
  211 |   await expect(
  212 |     page.getByRole("button", { name: `Drag "${title}"` }),
> 213 |   ).toBeVisible({ timeout: 15_000 });
      |     ^ Error: expect(locator).toBeVisible() failed
  214 | }
  215 | 
  216 | /** Review lives in the header on desktop and in the account menu on mobile. */
  217 | export async function goToReview(page: Page) {
  218 |   const headerLink = page.getByRole("link", { name: "Review" });
  219 |   if (await headerLink.isVisible()) {
  220 |     await headerLink.click();
  221 |   } else {
  222 |     await page.getByRole("button", { name: "Account menu" }).click();
  223 |     await page.getByRole("menuitem", { name: "Weekly review" }).click();
  224 |   }
  225 |   await expect(page).toHaveURL(/\/review/);
  226 | }
  227 | 
```
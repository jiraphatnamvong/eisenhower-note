# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: calendar.spec.ts >> calendar (M3) >> week view renders with time axis, navigation, and view switcher
- Location: e2e/calendar.spec.ts:14:7

# Error details

```
TimeoutError: page.waitForURL: Timeout 10000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
============================================================
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e3]:
      - generic [ref=e4]:
        - generic [ref=e5]: E
        - generic [ref=e6]:
          - heading "Eisenhower Note" [level=1] [ref=e7]
          - paragraph [ref=e8]: Sign in to your workspace
      - generic [ref=e9]:
        - generic [ref=e10]:
          - generic [ref=e11]: Email
          - textbox "Email" [ref=e12]:
            - /placeholder: you@example.com
        - generic [ref=e13]:
          - generic [ref=e14]: Password
          - textbox "Password" [ref=e15]:
            - /placeholder: ••••••••
        - alert [ref=e16]: Invalid login credentials
        - button "Sign in" [ref=e17]
      - paragraph [ref=e18]:
        - text: Don’t have an account?
        - button "Sign up" [ref=e19]
  - region "Notifications alt+T"
  - alert [ref=e20]
```

# Test source

```ts
  102 |   if (chunks.length === 0) return null;
  103 |   const joined = chunks.map((c) => c.value).join("");
  104 |   const candidates = new Set<string>([joined]);
  105 |   try {
  106 |     candidates.add(decodeURIComponent(joined));
  107 |   } catch {
  108 |     // not URL-encoded
  109 |   }
  110 |   for (const candidate of candidates) {
  111 |     try {
  112 |       const json = candidate.startsWith("base64-")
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
> 202 |     await page.waitForURL(/\/$/, { timeout: 10_000 });
      |                ^ TimeoutError: page.waitForURL: Timeout 10000ms exceeded.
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
  213 |   ).toBeVisible({ timeout: 15_000 });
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
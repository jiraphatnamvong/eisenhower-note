// The public face of the site: used by the root metadata, robots.txt and the
// sitemap. NEXT_PUBLIC_SITE_URL overrides the address (e.g. a custom domain).

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://eisenhower-note.vercel.app";

export const SITE_NAME = "Eisenhower Note";

/** One sentence for search results and link previews. */
export const SITE_DESCRIPTION =
  "An Eisenhower matrix and a calendar in one: sort tasks by urgency and importance, then give what matters a time slot.";

/**
 * The homepage's title in search results. It names the method people search
 * for ("Eisenhower matrix"); the tagline stays on the page and share image.
 */
export const SITE_SEARCH_TITLE = `${SITE_NAME} — Eisenhower matrix and calendar in one`;

/** Short line under the name (share image, manifest). */
export const SITE_TAGLINE = "Decide what matters. Commit time to it.";

/** Shown as "Built by …" on the homepage. Change the name freely. */
export const SITE_AUTHOR = {
  name: "jiraphatnamvong",
  url: "https://github.com/jiraphatnamvong",
};

/** The public source code. */
export const SITE_REPO_URL =
  "https://github.com/jiraphatnamvong/eisenhower-note";

// The public face of the site: used by the root metadata, robots.txt and the
// sitemap. NEXT_PUBLIC_SITE_URL overrides the address (e.g. a custom domain).

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://eisenhower-note.vercel.app";

export const SITE_NAME = "Eisenhower Note";

/** One sentence for search results and link previews. */
export const SITE_DESCRIPTION =
  "An Eisenhower matrix and a calendar in one: sort tasks by urgency and importance, then give what matters a time slot.";

/** Short line under the name (share image, manifest). */
export const SITE_TAGLINE = "Decide what matters. Commit time to it.";

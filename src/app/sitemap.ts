import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// The one page worth ranking: the homepage. Sign-in pages stay crawlable
// (robots.ts) and reachable from it, but aren't put forward to search.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 }];
}

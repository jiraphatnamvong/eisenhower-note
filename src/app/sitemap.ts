import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// The public pages worth indexing: the homepage (what signed-out visitors
// see at "/") and sign in.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/login`, changeFrequency: "yearly", priority: 0.5 },
  ];
}

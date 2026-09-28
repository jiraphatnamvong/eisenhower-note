import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// The one public page worth indexing: "/" sends signed-out visitors here.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/login`, changeFrequency: "monthly", priority: 1 },
  ];
}

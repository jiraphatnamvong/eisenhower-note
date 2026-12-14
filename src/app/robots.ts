import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// Only the sign-in pages are public; everything else is a signed-in user's
// own data (and redirects crawlers to /login anyway).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/login", "/forgot-password"],
      disallow: [
        "/notes",
        "/calendar",
        "/dashboard",
        "/triage",
        "/review",
        "/reset-password",
        "/auth/",
        "/api/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

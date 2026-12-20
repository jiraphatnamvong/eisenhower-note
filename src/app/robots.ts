import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// Public: the homepage ("/") and the sign-in pages. Everything else is a
// signed-in user's own data. /welcome and /review aren't listed: they
// redirect permanently, and crawlers must be allowed to see that.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/$", "/login", "/signup", "/forgot-password"],
      disallow: [
        "/demo",
        "/matrix",
        "/notes",
        "/calendar",
        "/dashboard",
        "/triage",
        "/reset-password",
        "/auth/",
        "/api/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

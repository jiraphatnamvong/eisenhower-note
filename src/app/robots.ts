import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

// Public: the homepage ("/", served from /welcome to signed-out visitors)
// and the sign-in pages. Everything else is a signed-in user's own data.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/$", "/login", "/forgot-password"],
      disallow: [
        "/welcome",
        "/demo",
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

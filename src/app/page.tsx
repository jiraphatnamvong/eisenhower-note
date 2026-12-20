import type { Metadata } from "next";

import { HomeScreen } from "@/components/home/home-screen";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  SITE_AUTHOR,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_SEARCH_TITLE,
  SITE_URL,
} from "@/lib/site";

// The public homepage, the same page for everyone: signed in or not, "/"
// never changes with the session (the workspace is /matrix). Nothing here
// reads cookies, so the page is built once and served static.
export const metadata: Metadata = {
  title: { absolute: SITE_SEARCH_TITLE },
  alternates: { canonical: "/" },
};

// Structured data: tells search engines this page is a free web app.
// No ratings: there are none to report, and made-up ones break Google's rules.
const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  description: SITE_DESCRIPTION,
  applicationCategory: "ProductivityApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  inLanguage: "en",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  author: { "@type": "Person", name: SITE_AUTHOR.name, url: SITE_AUTHOR.url },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        // "<" escaped so no string in the data can close the script tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c"),
        }}
      />
      <HomeScreen configured={isSupabaseConfigured()} />
    </>
  );
}

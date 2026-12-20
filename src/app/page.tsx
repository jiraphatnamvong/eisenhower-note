import type { Metadata } from "next";

import { HomeScreen } from "@/components/home/home-screen";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

// The public homepage, the same page for everyone: signed in or not, "/"
// never changes with the session (the workspace is /matrix). Nothing here
// reads cookies, so the page is built once and served static.
export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} — ${SITE_TAGLINE}` },
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <HomeScreen configured={isSupabaseConfigured()} />;
}

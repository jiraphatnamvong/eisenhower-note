import type { Metadata } from "next";

import { HomeScreen } from "@/components/home/home-screen";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

// The public homepage. Visitors see it at "/" (src/proxy.ts rewrites a
// signed-out "/" here), so "/" is its canonical address.
export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} — ${SITE_TAGLINE}` },
  alternates: { canonical: "/" },
};

export default function WelcomePage() {
  return <HomeScreen configured={isSupabaseConfigured()} />;
}

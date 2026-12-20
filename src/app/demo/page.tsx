import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DemoLaunch } from "@/components/auth/demo-launch";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { ROUTES } from "@/lib/routes";

// A shareable link that opens the guest demo. Kept out of search results:
// it signs the visitor in, so it isn't a page to index.
export const metadata: Metadata = {
  title: "Try the demo",
  robots: { index: false, follow: false },
};

export default async function DemoPage() {
  const configured = isSupabaseConfigured();
  if (configured) {
    // Signed in already (a guest or a real account): keep that session.
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    if (user) redirect(ROUTES.matrix);
  }
  return <DemoLaunch configured={configured} />;
}

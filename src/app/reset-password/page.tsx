import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

import { ResetPasswordScreen } from "@/components/auth/reset-password-screen";

export const metadata = { title: "Choose a new password — Eisenhower Note" };

export default async function ResetPasswordPage() {
  // Only reachable with the one-time recovery session from /auth/confirm.
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    if (!user) redirect("/forgot-password?error=link");
  }

  return <ResetPasswordScreen configured={isSupabaseConfigured()} />;
}

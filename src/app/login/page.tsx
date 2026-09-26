import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

import { LoginScreen } from "@/components/auth/login-screen";

export const metadata = { title: "Sign in — Eisenhower Note" };

export default async function LoginPage() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    if (user) redirect("/");
  }

  return <LoginScreen configured={isSupabaseConfigured()} />;
}

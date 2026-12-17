import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

import { LoginScreen } from "@/components/auth/login-screen";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    if (user) redirect("/");
  }

  return (
    <LoginScreen
      configured={isSupabaseConfigured()}
      initialMode={mode === "sign-up" ? "sign-up" : "sign-in"}
    />
  );
}

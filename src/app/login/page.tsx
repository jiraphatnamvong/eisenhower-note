import { permanentRedirect, redirect } from "next/navigation";

import { ROUTES } from "@/lib/routes";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

import { LoginScreen } from "@/components/auth/login-screen";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  // The old address of "Create your account" (before /signup).
  const { mode } = await searchParams;
  if (mode === "sign-up") permanentRedirect(ROUTES.signUp);

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    if (user) redirect(ROUTES.matrix);
  }

  return <LoginScreen configured={isSupabaseConfigured()} mode="sign-in" />;
}

import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/routes";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

import { LoginScreen } from "@/components/auth/login-screen";

export const metadata = { title: "Create your account" };

export default async function SignUpPage() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    if (user) redirect(ROUTES.matrix);
  }

  return <LoginScreen configured={isSupabaseConfigured()} mode="sign-up" />;
}

import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { ROUTES } from "@/lib/routes";

import { ForgotPasswordScreen } from "@/components/auth/forgot-password-screen";

export const metadata = { title: "Reset password" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    if (user) redirect(ROUTES.matrix);
  }

  const { error } = await searchParams;

  return (
    <ForgotPasswordScreen
      configured={isSupabaseConfigured()}
      linkExpired={error === "link"}
    />
  );
}

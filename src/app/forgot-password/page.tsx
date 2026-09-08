import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata = { title: "Reset password — Eisenhower Note" };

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
    if (user) redirect("/");
  }

  const { error } = await searchParams;

  return (
    <ForgotPasswordForm
      configured={isSupabaseConfigured()}
      linkExpired={error === "link"}
    />
  );
}

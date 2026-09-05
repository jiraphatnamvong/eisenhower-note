"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = {
  error?: string;
  message?: string;
};

const NOT_CONFIGURED: AuthFormState = {
  error:
    "Supabase is not configured yet. Set NEXT_PUBLIC_SUPABASE_URL and " +
    "NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local (see docs/SUPABASE_SETUP.md).",
};

function credentials(formData: FormData) {
  return {
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
}

export async function login(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(
    credentials(formData),
  );

  if (error) {
    return {
      error:
        error.name === "AuthRetryableFetchError" ||
        error.message === "Failed to fetch"
          ? "Could not reach Supabase. Check your connection and .env.local values."
          : error.message,
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signup(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp(credentials(formData));

  if (error) {
    return {
      error:
        error.name === "AuthRetryableFetchError" ||
        error.message === "Failed to fetch"
          ? "Could not reach Supabase. Check your connection and .env.local values."
          : error.message,
    };
  }

  // Email confirmation enabled → no session yet.
  if (!data.session) {
    return {
      message: "Account created. Check your email to confirm it, then sign in.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut().catch(() => undefined);
  }
  revalidatePath("/", "layout");
  redirect("/login");
}

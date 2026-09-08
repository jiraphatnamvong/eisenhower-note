"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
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

export async function requestPasswordReset(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter your email address." };

  const headerStore = await headers();
  const origin =
    headerStore.get("origin") ??
    `${headerStore.get("x-forwarded-proto") ?? "http"}://${headerStore.get("host")}`;

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  });

  if (
    error &&
    (error.name === "AuthRetryableFetchError" ||
      error.message === "Failed to fetch")
  ) {
    return {
      error:
        "Could not reach Supabase. Check your connection and .env.local values.",
    };
  }

  // Generic message regardless of outcome — don't reveal whether the email exists.
  return {
    message: "If that email has an account, a reset link is on its way.",
  };
}

export async function updatePassword(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;

  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return {
      error:
        error.name === "AuthRetryableFetchError" ||
        error.message === "Failed to fetch"
          ? "Could not reach Supabase. Check your connection and .env.local values."
          : error.message,
    };
  }

  // End the one-time recovery session — the user signs in with the new password.
  await supabase.auth.signOut().catch(() => undefined);
  revalidatePath("/", "layout");
  return { message: "Password updated. Sign in with your new password." };
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut().catch(() => undefined);
  }
  revalidatePath("/", "layout");
  redirect("/login");
}

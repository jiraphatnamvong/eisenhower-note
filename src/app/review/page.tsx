import { redirect } from "next/navigation";

import { ReviewClient } from "@/components/review/review-client";
import { resolveAuth } from "@/lib/auth/resolve-auth";

export const metadata = { title: "Review — Eisenhower Note" };

export default async function ReviewPage() {
  const auth = await resolveAuth();

  if (auth.kind === "redirect") redirect("/login");
  return <ReviewClient notice={auth.kind === "notice" ? auth.notice : null} />;
}

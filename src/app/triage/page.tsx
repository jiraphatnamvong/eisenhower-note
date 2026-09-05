import { redirect } from "next/navigation";

import { TriageClient } from "@/components/triage/triage-client";
import { resolveAuth } from "@/lib/auth/resolve-auth";

export const metadata = { title: "Triage — Eisenhower Note" };

export default async function TriagePage() {
  const auth = await resolveAuth();

  if (auth.kind === "redirect") redirect("/login");
  return <TriageClient notice={auth.kind === "notice" ? auth.notice : null} />;
}

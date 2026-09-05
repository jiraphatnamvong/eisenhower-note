import { redirect } from "next/navigation";

import { Workspace } from "@/components/workspace/workspace";
import { resolveAuth } from "@/lib/auth/resolve-auth";

export default async function HomePage() {
  const auth = await resolveAuth();

  if (auth.kind === "redirect") redirect("/login");
  if (auth.kind === "notice") {
    return <Workspace userEmail={null} notice={auth.notice} />;
  }
  return <Workspace userEmail={auth.userEmail} />;
}

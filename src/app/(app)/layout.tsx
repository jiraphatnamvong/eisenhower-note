import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell/app-shell";
import { resolveAuth } from "@/lib/auth/resolve-auth";

/** Auth guard + app chrome (sidebar/tabs, header, global overlays). */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await resolveAuth();

  if (auth.kind === "redirect") redirect("/login");
  return (
    <AppShell
      userEmail={auth.kind === "authed" ? auth.userEmail : null}
      isGuest={auth.kind === "authed" && auth.isGuest}
      notice={auth.kind === "notice" ? auth.notice : null}
    >
      {children}
    </AppShell>
  );
}

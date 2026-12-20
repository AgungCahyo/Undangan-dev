import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import {
  ensurePersonalWorkspaceForUser,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";
import { DashboardClient } from "@/src/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard — PXLB Undangan Digital",
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?next=/dashboard");
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  if (!wsRes.ok) {
    return (
      <DashboardClient
        userEmail={auth.user.email ?? ""}
        workspaces={[]}
        initialInvitations={[]}
        schemaError={wsRes.error}
      />
    );
  }

  const invRes = await listUserInvitations(auth.supabase);
  if (!invRes.ok) {
    return (
      <DashboardClient
        userEmail={auth.user.email ?? ""}
        workspaces={wsRes.data}
        initialInvitations={[]}
        schemaError={invRes.error}
      />
    );
  }

  return (
    <DashboardClient
      userEmail={auth.user.email ?? ""}
      workspaces={wsRes.data}
      initialInvitations={invRes.data}
    />
  );
}

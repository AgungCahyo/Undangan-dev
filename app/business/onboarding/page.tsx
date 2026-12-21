import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { getResellerOverview } from "@/src/modules/reseller/supabase-reseller";
import { WorkspaceHeader } from "@/src/components/dashboard/WorkspaceHeader";
import { BusinessOnboardingClient } from "@/src/components/business/BusinessOnboardingClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Aktivasi Reseller — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function BusinessOnboardingPage() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?next=%2Fbusiness%2Fonboarding");
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  if (!wsRes.ok || wsRes.data.length === 0) {
    redirect("/dashboard");
  }

  const activeWs = wsRes.data[0]!;
  const overviewRes = await getResellerOverview(auth, activeWs.id);

  const profile = overviewRes.ok ? overviewRes.data.workspace.businessProfile : {};
  const branding = overviewRes.ok ? overviewRes.data.workspace.branding : {};
  const tenantType = overviewRes.ok ? overviewRes.data.workspace.tenantType : "personal";

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <WorkspaceHeader
        active="business"
        workspaceName={activeWs.name}
        userEmail={auth.user.email ?? undefined}
        tenantType={tenantType}
      />
      <main>
        <BusinessOnboardingClient
          workspaceId={activeWs.id}
          initialBusinessName={String(profile.displayName ?? activeWs.name ?? "")}
          initialTenantType={tenantType}
          initialCity={String(profile.city ?? "")}
          initialWhatsapp={String(profile.whatsapp ?? "")}
          initialEmail={String(profile.email ?? auth.user.email ?? "")}
          initialDescription={String(profile.description ?? "")}
          initialAccentColor={String(branding.accentColor ?? "#6B7A5E")}
          canManage={activeWs.role === "owner"}
        />
      </main>
    </div>
  );
}

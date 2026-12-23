import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import {
  ensurePersonalWorkspaceForUser,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";
import { pickPersonalWorkspace } from "@/src/server/workspace-tenant";
import {
  TEMPLATE_KEYS,
  getTemplateCatalogItem,
  type StarterTemplateKey,
} from "@/src/modules/invitations/starter";
import { OnboardingClient } from "@/src/components/onboarding/OnboardingClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Onboarding — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const sp = await searchParams;
  const matchedTemplate = sp.template ? getTemplateCatalogItem(sp.template) : null;
  const nextTarget = matchedTemplate
    ? `/onboarding?template=${encodeURIComponent(matchedTemplate.slug)}`
    : "/onboarding";

  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect(`/login?next=${encodeURIComponent(nextTarget)}`);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth);
  const activeWs = wsRes.ok ? pickPersonalWorkspace(wsRes.data) : undefined;
  const invRes = await listUserInvitations(auth.supabase);
  const hasExistingInvitations = invRes.ok && invRes.data.length > 0;

  const { data: profile } = await auth.supabase
    .from("profiles")
    .select("full_name")
    .eq("id", auth.user.id)
    .maybeSingle();

  const metaFullName =
    typeof auth.user.user_metadata?.full_name === "string"
      ? auth.user.user_metadata.full_name.trim()
      : "";
  const metaName =
    typeof auth.user.user_metadata?.name === "string"
      ? auth.user.user_metadata.name.trim()
      : "";
  const initialFullName =
    (profile?.full_name as string | null)?.trim() ||
    metaFullName ||
    metaName ||
    auth.user.email?.split("@")[0] ||
    "";
  const initialWorkspaceName = activeWs?.name || initialFullName || "Pengguna";
  const initialTemplateKey: StarterTemplateKey = matchedTemplate?.key ?? TEMPLATE_KEYS[0];

  return (
    <OnboardingClient
      initialFullName={initialFullName}
      initialWorkspaceName={initialWorkspaceName}
      initialTemplateKey={initialTemplateKey}
      hasPreselectedTemplate={Boolean(matchedTemplate)}
      userEmail={auth.user.email ?? ""}
      hasExistingInvitations={hasExistingInvitations}
    />
  );
}

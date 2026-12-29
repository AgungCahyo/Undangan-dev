import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import {
  ensurePersonalWorkspaceForUser,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";
import {
  TEMPLATE_KEYS,
  getTemplateCatalogItem,
  type StarterTemplateKey,
} from "@/src/modules/invitations/starter";
import { OnboardingClient } from "@/src/components/onboarding/OnboardingClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Mulai Buat Undangan — ${BRAND_META_SUFFIX}`,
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

  await ensurePersonalWorkspaceForUser(auth);
  const invRes = await listUserInvitations(auth.supabase);
  const hasExistingInvitations = invRes.ok && invRes.data.length > 0;
  const initialTemplateKey: StarterTemplateKey = matchedTemplate?.key ?? TEMPLATE_KEYS[0];

  return (
    <OnboardingClient
      initialTemplateKey={initialTemplateKey}
      hasPreselectedTemplate={Boolean(matchedTemplate)}
      hasExistingInvitations={hasExistingInvitations}
    />
  );
}

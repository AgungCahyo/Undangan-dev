import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { safeRedirectPath } from "@/src/lib/safe-redirect";
import { LoginFormClient } from "@/src/components/auth/LoginFormClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Daftar Akun — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; template?: string }>;
}) {
  const sp = await searchParams;
  const fallbackNext = sp.template
    ? `/onboarding?template=${encodeURIComponent(sp.template)}`
    : "/onboarding";
  const nextPath = safeRedirectPath(sp.next, fallbackNext);

  const auth = await getAuthenticatedUser();
  if (auth) {
    redirect(nextPath);
  }

  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const allowSignUp = process.env.NEXT_PUBLIC_ALLOW_SIGNUP !== "false";

  return (
    <LoginFormClient
      initialMode="signup"
      nextPath={nextPath}
      selectedTemplate={sp.template}
      isConfigured={isConfigured}
      allowSignUp={allowSignUp}
    />
  );
}

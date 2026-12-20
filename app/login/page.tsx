import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { safeRedirectPath } from "@/src/lib/safe-redirect";
import { LoginFormClient } from "@/src/components/auth/LoginFormClient";

import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Masuk — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const nextPath = safeRedirectPath(sp.next, "/dashboard");

  const auth = await getAuthenticatedUser();
  if (auth) {
    redirect(nextPath);
  }

  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const allowSignUp = process.env.NEXT_PUBLIC_ALLOW_SIGNUP === "true";

  const initialError =
    sp.error === "auth_callback_failed"
      ? "Sesi verifikasi gagal diproses. Silakan coba masuk kembali."
      : undefined;

  return (
    <LoginFormClient
      nextPath={nextPath}
      isConfigured={isConfigured}
      allowSignUp={allowSignUp}
      initialError={initialError}
    />
  );
}

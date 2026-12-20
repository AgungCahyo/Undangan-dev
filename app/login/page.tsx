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
  searchParams: Promise<{ next?: string; error?: string; mode?: string; template?: string }>;
}) {
  const sp = await searchParams;
  const fallbackNext = sp.template
    ? `/dashboard?template=${encodeURIComponent(sp.template)}`
    : "/dashboard";
  const nextPath = safeRedirectPath(sp.next, fallbackNext);

  const auth = await getAuthenticatedUser();
  if (auth) {
    redirect(nextPath);
  }

  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const allowSignUp = process.env.NEXT_PUBLIC_ALLOW_SIGNUP !== "false";

  const initialError =
    sp.error === "auth_callback_failed"
      ? "Sesi verifikasi gagal diproses atau tautan sudah kedaluwarsa. Silakan coba masuk kembali atau minta tautan baru."
      : sp.error === "session_expired"
        ? "Sesi Anda telah berakhir. Silakan masuk kembali."
        : undefined;

  return (
    <LoginFormClient
      initialMode={sp.mode === "signup" && allowSignUp ? "signup" : "signin"}
      nextPath={nextPath}
      selectedTemplate={sp.template}
      isConfigured={isConfigured}
      allowSignUp={allowSignUp}
      initialError={initialError}
    />
  );
}

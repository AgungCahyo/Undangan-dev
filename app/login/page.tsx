import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { safeAuthNextPath, resolvePostAuthTemplateDestination } from "@/src/lib/safe-redirect";
import { listUserInvitations } from "@/src/modules/invitations/supabase-repository";
import { LoginFormClient } from "@/src/components/auth/LoginFormClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Masuk — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  auth_callback_failed:
    "Sesi verifikasi gagal diproses atau tautan sudah kedaluwarsa. Silakan coba masuk kembali atau minta tautan baru.",
  auth_not_configured:
    "Autentikasi Supabase belum dikonfigurasi pada environment ini.",
  oauth_cancelled:
    "Proses masuk dengan Google dibatalkan. Silakan coba kembali bila Anda ingin melanjutkan.",
  oauth_provider_disabled:
    "Login dengan Google belum diaktifkan pada server autentikasi. Gunakan email dan kata sandi untuk masuk.",
  oauth_account_conflict:
    "Email Google ini sudah terhubung dengan metode masuk lain. Silakan masuk menggunakan email dan kata sandi Anda terlebih dahulu.",
  oauth_pkce_expired:
    "Sesi masuk Google tidak ditemukan atau sudah kedaluwarsa. Silakan ulangi proses masuk dari halaman ini.",
  session_expired: "Sesi Anda telah berakhir. Silakan masuk kembali.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; mode?: string; template?: string }>;
}) {
  const sp = await searchParams;
  const fallbackNext = sp.template
    ? `/onboarding?template=${encodeURIComponent(sp.template)}`
    : "/dashboard";
  const nextPath = safeAuthNextPath(sp.next, fallbackNext);

  const auth = await getAuthenticatedUser();
  if (auth) {
    if (sp.template) {
      const invRes = await listUserInvitations(auth.supabase);
      const hasInvitations = invRes.ok && invRes.data.length > 0;
      redirect(resolvePostAuthTemplateDestination(nextPath, hasInvitations));
    }
    redirect(nextPath);
  }

  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const allowSignUp = process.env.NEXT_PUBLIC_ALLOW_SIGNUP !== "false";
  const initialError = sp.error ? LOGIN_ERROR_MESSAGES[sp.error] : undefined;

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

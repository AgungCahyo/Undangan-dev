import type { Metadata } from "next";
import { getAuthenticatedUser } from "@/src/server/auth";
import { ResetPasswordClient } from "@/src/components/auth/ResetPasswordClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Atur Ulang Kata Sandi — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const auth = isConfigured ? await getAuthenticatedUser() : null;

  const initialError =
    sp.error === "invalid_or_expired"
      ? "Tautan reset kata sandi tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru."
      : undefined;

  return (
    <ResetPasswordClient
      hasSession={Boolean(auth)}
      isConfigured={isConfigured}
      initialError={initialError}
    />
  );
}

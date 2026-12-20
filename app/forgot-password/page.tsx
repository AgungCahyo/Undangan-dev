import type { Metadata } from "next";
import { ForgotPasswordClient } from "@/src/components/auth/ForgotPasswordClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Lupa Kata Sandi — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  const isConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  return <ForgotPasswordClient isConfigured={isConfigured} />;
}

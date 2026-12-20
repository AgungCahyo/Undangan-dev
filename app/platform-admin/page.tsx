import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/src/server/auth";
import { getPlatformAdminOverview } from "@/src/modules/billing/supabase-billing";
import { PlatformAdminClient } from "@/src/components/platform-admin/PlatformAdminClient";

import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Platform Admin — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

export default async function PlatformAdminPage() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    redirect("/login?next=%2Fplatform-admin");
  }

  const { data: profile } = await auth.supabase
    .from("profiles")
    .select("platform_role")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (profile?.platform_role !== "platform_admin") {
    return (
      <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-[var(--border)] bg-[var(--bg-elevated)] p-8 space-y-4 text-center">
          <h1 className="font-display text-2xl">Akses Terbatas</h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">
            Halaman ini hanya dapat diakses oleh administrator platform.
          </p>
          <Link href="/dashboard" className="btn-editorial inline-flex justify-center">
            Kembali ke Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const overview = await getPlatformAdminOverview();
  if (!overview.ok) {
    return (
      <main className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-[var(--border)] bg-[var(--bg-elevated)] p-8 space-y-3 text-center">
          <h1 className="font-display text-2xl">Gagal Memuat Data</h1>
          <p className="font-body text-sm text-[var(--text-secondary)]">{overview.error}</p>
        </div>
      </main>
    );
  }

  return (
    <PlatformAdminClient
      initialOverview={overview.data}
      adminEmail={auth.user.email ?? ""}
    />
  );
}

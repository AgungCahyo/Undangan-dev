import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { resolveInvitationByEditToken } from "@/src/modules/reseller/supabase-reseller";
import { CustomerAssistedEditorClient } from "@/src/components/business/CustomerAssistedEditorClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Formulir Isi Data Undangan — ${BRAND_META_SUFFIX}`,
  robots: { index: false, follow: false },
};

interface ShareEditPageProps {
  params: Promise<{ token: string }>;
}

export default async function ShareEditPage({ params }: ShareEditPageProps) {
  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);

  if (!resolved.ok) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full border border-[var(--border)] bg-[var(--bg-elevated)] p-8 space-y-4 text-center">
          <div className="mx-auto inline-flex items-center justify-center h-11 w-11 border border-[var(--border)] text-[var(--text-tertiary)]">
            <Lock size={18} aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-light text-[var(--text-primary)]">
            Tautan Tidak Tersedia
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
            {resolved.error} Silakan hubungi penyedia layanan undangan Anda untuk meminta tautan
            baru.
          </p>
        </div>
      </div>
    );
  }

  const doc = resolved.data.document;
  const quoteSec = doc.sections.find((s) => s.type === "quote");
  const closingSec = doc.sections.find((s) => s.type === "closing");

  return (
    <CustomerAssistedEditorClient
      token={token}
      title={resolved.data.title}
      expiresAt={resolved.data.expiresAt}
      initialFields={{
        brideFullName: doc.couple.bride.fullName,
        brideShortName: doc.couple.bride.shortName,
        groomFullName: doc.couple.groom.fullName,
        groomShortName: doc.couple.groom.shortName,
        weddingDate: doc.wedding.date,
        openingQuote:
          quoteSec && quoteSec.type === "quote" ? String(quoteSec.props.text ?? "") : "",
        closingMessage:
          closingSec && closingSec.type === "closing" ? String(closingSec.props.message ?? "") : "",
      }}
    />
  );
}

import type { Metadata } from "next";
import { Lock, MessageCircle } from "lucide-react";
import { resolveInvitationByEditToken } from "@/src/modules/reseller/supabase-reseller";
import { getTemplateCatalogItem } from "@/src/modules/invitations/templates-catalog";
import { buildManualWhatsAppUrl } from "@/src/modules/guests/message-template";
import { CustomerAssistedEditorClient } from "@/src/components/business/CustomerAssistedEditorClient";
import { BRAND_META_SUFFIX } from "@/src/config/brand";

export const dynamic = "force-dynamic";

interface ShareEditPageProps {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({ params }: ShareEditPageProps): Promise<Metadata> {
  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  const suffix = resolved.ok && resolved.data.branding?.displayName
    ? resolved.data.branding.displayName
    : BRAND_META_SUFFIX;

  return {
    title: `Ruang Undangan — ${suffix}`,
    robots: { index: false, follow: false },
  };
}

export default async function ShareEditPage({ params }: ShareEditPageProps) {
  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);

  if (!resolved.ok) {
    const expiredPartner = resolved.expiredPartner;
    const whatsappHref = expiredPartner?.whatsapp
      ? buildManualWhatsAppUrl({
          phone: expiredPartner.whatsapp,
          message: `Halo ${expiredPartner.displayName}, tautan pengisian data undangan saya sudah kedaluwarsa. Mohon dibantu kirim tautan baru ya. Terima kasih.`,
        })
      : null;

    return (
      <div className="kn-workspace min-h-screen flex items-center justify-center px-4 py-16">
        <div className="ws-card max-w-md w-full p-8 space-y-4 text-center">
          <div className="mx-auto inline-flex items-center justify-center h-12 w-12 rounded-[10px] bg-[var(--ws-soft)] text-[var(--ws-accent)]">
            <Lock size={20} aria-hidden="true" />
          </div>
          {expiredPartner ? (
            <>
              <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                Tautan sudah kedaluwarsa
              </h1>
              <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                Tautan pengisian data dari{" "}
                <strong className="font-semibold text-[var(--ws-text)]">
                  {expiredPartner.displayName}
                </strong>{" "}
                sudah berakhir. Silakan minta tautan baru untuk melanjutkan pengisian.
              </p>
              {whatsappHref ? (
                <div className="pt-1">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ws-btn-primary min-h-[44px] w-full inline-flex items-center justify-center gap-2"
                  >
                    <MessageCircle size={16} aria-hidden="true" />
                    Hubungi lewat WhatsApp
                  </a>
                </div>
              ) : (
                <p className="text-xs text-[var(--ws-text-muted)]">
                  Hubungi tim {expiredPartner.displayName} untuk mendapatkan tautan baru.
                </p>
              )}
            </>
          ) : (
            <>
              <h1 className="text-xl font-semibold tracking-[-0.02em] text-[var(--ws-text)]">
                Tautan tidak tersedia
              </h1>
              <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                {resolved.error} Silakan hubungi tim undangan Anda untuk meminta tautan baru.
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  const doc = resolved.data.document;
  const quoteSec = doc.sections.find((s) => s.type === "quote");
  const closingSec = doc.sections.find((s) => s.type === "closing");
  const eventsSec = doc.sections.find((s) => s.type === "events");
  const gallerySec = doc.sections.find((s) => s.type === "gallery");
  const allowMedia = resolved.data.scopes.includes("media");
  const templateMeta = doc.template?.id ? getTemplateCatalogItem(doc.template.id) : null;
  const galleryItems =
    gallerySec && gallerySec.type === "gallery"
      ? gallerySec.props.items.map((item) => ({
          id: String(item.id),
          src: item.src,
          alt: item.alt || "Foto galeri undangan",
        }))
      : [];

  return (
    <CustomerAssistedEditorClient
      token={token}
      invitationSlug={resolved.data.slug}
      invitationStatus={resolved.data.invitationStatus}
      expiryMode={resolved.data.expiryMode}
      scopes={resolved.data.scopes}
      title={resolved.data.title}
      expiresAt={resolved.data.expiresAt}
      initialSubmittedAt={resolved.data.submittedAt}
      initialLastUsedAt={resolved.data.lastUsedAt}
      initialRevisionNumber={resolved.data.revisionNumber}
      initialDocument={doc}
      branding={resolved.data.branding}
      designLabel={templateMeta?.label}
      designPreviewImage={templateMeta?.previewImage}
      allowMedia={allowMedia}
      photoWallEntitled={resolved.data.photoWallEntitled}
      photoBoothEntitled={resolved.data.photoBoothEntitled}
      initialMedia={{
        coverUrl: doc.cover.image,
        bridePhotoUrl: doc.couple.bride.photo,
        groomPhotoUrl: doc.couple.groom.photo,
        hasGallery: Boolean(gallerySec),
        galleryCount: galleryItems.length,
        galleryItems,
      }}
      initialFields={{
        brideFullName: doc.couple.bride.fullName,
        brideShortName: doc.couple.bride.shortName,
        brideParents: doc.couple.bride.parents.slice(0, 2),
        groomFullName: doc.couple.groom.fullName,
        groomShortName: doc.couple.groom.shortName,
        groomParents: doc.couple.groom.parents.slice(0, 2),
        weddingDate: doc.wedding.date,
        openingQuote:
          quoteSec && quoteSec.type === "quote" ? String(quoteSec.props.text ?? "") : "",
        closingMessage:
          closingSec && closingSec.type === "closing" ? String(closingSec.props.message ?? "") : "",
        events:
          eventsSec && eventsSec.type === "events"
            ? eventsSec.props.items.map((item) => ({
                id: item.id,
                title: item.title,
                dateISO: item.dateISO,
                timeText: item.times[0]?.value ?? "",
                venue: item.venue,
                address: item.address,
              }))
            : [],
      }}
    />
  );
}

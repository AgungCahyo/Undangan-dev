import { notFound } from "next/navigation";
import {
  renderInvitationOg,
  sanitizeGuestFallbackName,
} from "@/src/lib/og/invitation-og";
import { splitGuestSegment } from "@/src/lib/guest-token";
import { resolveVerifiedGuestLink } from "@/src/server/guest-access";
import {
  resolvePublishedInvitationBySlug,
  resolvePublishedSlugRedirect,
} from "@/src/modules/invitations/public-loader";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Undangan Pernikahan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string; guest: string }>;
}) {
  const { slug, guest } = await params;
  let resolved = await resolvePublishedInvitationBySlug(slug);
  if (!resolved) {
    const redirectTarget = await resolvePublishedSlugRedirect(slug);
    if (redirectTarget) {
      resolved = await resolvePublishedInvitationBySlug(redirectTarget);
    }
  }
  if (!resolved) {
    notFound();
  }

  const { slug: nameSlug, token } = splitGuestSegment(guest);
  const verifiedGuest =
    token && resolved.id ? await resolveVerifiedGuestLink(guest, resolved.id) : null;
  const guestDisplayName =
    verifiedGuest?.name?.trim() || sanitizeGuestFallbackName(nameSlug);

  const doc = resolved.document;
  return renderInvitationOg(guestDisplayName, {
    brideShort: doc.couple.bride.shortName,
    groomShort: doc.couple.groom.shortName,
    displayDate: doc.wedding.displayDate,
    themeName: doc.theme.name,
    coverImageUrl: doc.cover.image,
    coverObjectPosition: doc.cover.mediaStyle?.objectPosition,
    format: "jpeg",
  });
}

import { notFound } from "next/navigation";
import { renderInvitationOg } from "@/src/lib/og/invitation-og";
import { splitGuestSegment } from "@/src/lib/guest-token";
import { resolvePublishedInvitationBySlug } from "@/src/modules/invitations/public-loader";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Undangan Pernikahan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string; guest: string }>;
}) {
  const { slug, guest } = await params;
  const resolved = await resolvePublishedInvitationBySlug(slug);
  if (!resolved) {
    notFound();
  }

  const { slug: nameSlug } = splitGuestSegment(guest);
  const doc = resolved.document;
  return renderInvitationOg(nameSlug, {
    brideShort: doc.couple.bride.shortName,
    groomShort: doc.couple.groom.shortName,
    displayDate: doc.wedding.displayDate,
    themeName: doc.theme.name,
  });
}

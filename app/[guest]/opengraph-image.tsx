import { notFound } from "next/navigation";
import { renderInvitationOg } from "@/src/lib/og/invitation-og";
import { splitGuestSegment } from "@/src/lib/guest-token";
import { resolvePublishedInvitationBySlug } from "@/src/modules/invitations/public-loader";
import { serviceClient } from "@/src/server/db";
import { resolveInvitationScope } from "@/src/server/invitation-scope";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Undangan Pernikahan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default async function Image({
  params,
}: {
  params: Promise<{ guest: string }>;
}) {
  const { guest } = await params;
  const { slug: rawNameSlug, token } = splitGuestSegment(guest);

  if (!token) {
    const published = await resolvePublishedInvitationBySlug(safeDecode(guest).trim().toLowerCase());
    if (published) {
      return renderInvitationOg(undefined, {
        brideShort: published.document.couple.bride.shortName,
        groomShort: published.document.couple.groom.shortName,
        displayDate: published.document.wedding.displayDate,
        themeName: published.document.theme.name,
      });
    }
    notFound();
  }

  const db = serviceClient();
  if (!db) notFound();
  const scope = await resolveInvitationScope(db);
  if (!scope.ok || !scope.invitationId) notFound();

  const decodedName = safeDecode(rawNameSlug).trim();
  const slugCandidates = Array.from(
    new Set([rawNameSlug, encodeURIComponent(decodedName)].filter(Boolean))
  );
  const { data } = await db
    .from("guest_links")
    .select("name")
    .eq("invitation_id", scope.invitationId)
    .in("slug", slugCandidates)
    .eq("access_token", token)
    .maybeSingle();

  if (!data) notFound();
  return renderInvitationOg((data.name as string) || decodedName);
}

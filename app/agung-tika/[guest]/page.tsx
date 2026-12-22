import { splitGuestSegment } from "@/src/lib/guest-token";
import { LegacyRootGuestView } from "@/src/components/invitation/LegacyRootGuestView";

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default async function AgungTikaGuestPage({
  params,
}: {
  params: Promise<{ guest: string }>;
}) {
  const { guest } = await params;
  const { slug: rawNameSlug, token } = splitGuestSegment(guest);
  const decodedName = safeDecode(rawNameSlug).trim();

  return (
    <LegacyRootGuestView
      guestName={decodedName || "Tamu"}
      guestSlug={rawNameSlug || encodeURIComponent(decodedName)}
      accessToken={token ?? undefined}
    />
  );
}

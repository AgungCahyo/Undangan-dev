import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioE2EHarness } from "@/src/components/e2e/StudioE2EHarness";
import { getTemplateCatalogItem } from "@/src/modules/invitations/templates-catalog";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export const metadata: Metadata = {
  title: "Visual Studio Test Harness",
  robots: { index: false, follow: false },
};

export default async function E2EStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; guest?: string }>;
}) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const sp = await searchParams;
  const tplItem = sp.template ? getTemplateCatalogItem(sp.template) : null;
  const baseDoc = tplItem ? tplItem.document : nadiaDimasDocument;

  const seededDoc: InvitationDocumentV1 = {
    ...structuredClone(baseDoc),
    features: {
      ...baseDoc.features,
      backgroundMusic: true,
    },
    audio: {
      src: "/audio/wedding3.mp3",
      sourceType: "library",
      libraryTrackId: "wedding-3",
      title: "Melodi Senja",
      artist: "KalaNikah Ensemble",
      autoplayOnOpen: true,
      loop: true,
      volume: 0.45,
      startAtSec: 0,
      playerPosition: "floating-bar",
      playerStyle: "minimal",
    },
  };

  return (
    <StudioE2EHarness
      initialDocument={seededDoc}
      guestName={sp.guest?.trim() || "Tamu Undangan"}
    />
  );
}

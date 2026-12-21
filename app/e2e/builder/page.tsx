import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuilderE2EHarness } from "@/src/components/e2e/BuilderE2EHarness";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export const metadata: Metadata = {
  title: "Form Builder Test Harness",
  robots: { index: false, follow: false },
};

export default function E2EBuilderPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const seededDoc: InvitationDocumentV1 = {
    ...structuredClone(nadiaDimasDocument),
    features: {
      ...nadiaDimasDocument.features,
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

  return <BuilderE2EHarness initialDocument={seededDoc} />;
}

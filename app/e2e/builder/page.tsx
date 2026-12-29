import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuilderE2EHarness } from "@/src/components/e2e/BuilderE2EHarness";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import type { BuilderStepId } from "@/src/components/dashboard/builder/builder-helpers";

export const metadata: Metadata = {
  title: "Form Builder Test Harness",
  robots: { index: false, follow: false },
};

const GALLERY_FIXTURES = [
  "/assets/wedding/botanical-sage/cover.webp",
  "/assets/wedding/botanical-sage/bride.webp",
  "/assets/wedding/editorial-gold/cover.webp",
  "/assets/wedding/minimal-ivory/cover.webp",
  "/assets/wedding/rose-terracotta/cover.webp",
  "/assets/wedding/botanical-sage/groom.webp",
  "/assets/wedding/classic-burgundy/cover.webp",
  "/assets/wedding/coastal-navy/cover.webp",
  "/assets/wedding/the-heritage/cover.webp",
  "/assets/wedding/the-garden/cover.webp",
];

const VALID_STEPS: ReadonlySet<BuilderStepId> = new Set([
  "template",
  "content",
  "photos",
  "personalization",
  "preview",
  "publish",
]);

export default async function E2EBuilderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const sp = await searchParams;
  const tenant = sp.tenant === "reseller" ? "reseller" : "personal";
  const rawStep = typeof sp.step === "string" ? sp.step : undefined;
  const initialStep: BuilderStepId =
    rawStep && VALID_STEPS.has(rawStep as BuilderStepId)
      ? (rawStep as BuilderStepId)
      : "content";
  const galleryParam = typeof sp.gallery === "string" ? Number(sp.gallery) : null;
  const emptyOptional = sp.emptyOptional === "1";
  const legacyVariant = sp.legacyVariant === "1";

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

  if (galleryParam !== null && Number.isFinite(galleryParam) && galleryParam >= 0) {
    const count = Math.min(10, Math.floor(galleryParam));
    seededDoc.sections = seededDoc.sections.map((s) => {
      if (s.type !== "gallery") return s;
      return {
        ...s,
        visible: true,
        props: {
          ...s.props,
          items: Array.from({ length: count }, (_, idx) => ({
            id: `e2e-g-${idx + 1}`,
            src: GALLERY_FIXTURES[idx % GALLERY_FIXTURES.length]!,
            alt: `Foto galeri ${idx + 1}`,
            aspect: (idx % 3 === 0 ? "tall" : idx % 3 === 1 ? "wide" : "square") as "tall" | "wide" | "square",
          })),
        },
      };
    });
  }

  if (emptyOptional) {
    seededDoc.sections = seededDoc.sections.map((s) => {
      if (s.type === "story") {
        return { ...s, visible: true, props: { ...s.props, items: [] } };
      }
      if (s.type === "gallery") {
        return { ...s, visible: true, props: { ...s.props, items: [] } };
      }
      if (s.type === "digital_gift") {
        return { ...s, visible: true, props: { ...s.props, methods: [] } };
      }
      return s;
    });
  }

  if (legacyVariant) {
    seededDoc.sections = seededDoc.sections.map((s) => {
      if (s.type === "couple") {
        return { ...s, props: { ...s.props, layoutVariant: "editorial" } };
      }
      if (s.type === "events") {
        return { ...s, props: { ...s.props, layoutVariant: "timeline" } };
      }
      if (s.type === "story") {
        return { ...s, props: { ...s.props, layoutVariant: "stacked" } };
      }
      if (s.type === "gallery") {
        return { ...s, props: { ...s.props, layoutVariant: "grid" } };
      }
      return s;
    });
  }

  return (
    <BuilderE2EHarness
      initialDocument={seededDoc}
      tenantType={tenant}
      initialStep={initialStep}
    />
  );
}

import type { Metadata } from "next";
import { buildPublicTemplateSummaries } from "@/src/modules/invitations/template-summaries";
import { TemplatesGalleryClient } from "@/src/components/templates/TemplatesGalleryClient";
import { BRAND_NAME } from "@/src/config/brand";

const templatesTitle = `Koleksi Template Undangan Pernikahan — ${BRAND_NAME}`;
const templatesDescription =
  "Jelajahi koleksi template undangan pernikahan digital siap pakai dengan RSVP, ucapan, kalender acara, dan PhotoBooth.";

export const metadata: Metadata = {
  title: templatesTitle,
  description: templatesDescription,
  alternates: {
    canonical: "/templates",
  },
  openGraph: {
    title: templatesTitle,
    description: templatesDescription,
    url: "/templates",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: templatesTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: templatesTitle,
    description: templatesDescription,
    images: ["/twitter-image"],
  },
};

export default function TemplatesPage() {
  return <TemplatesGalleryClient items={buildPublicTemplateSummaries()} />;
}

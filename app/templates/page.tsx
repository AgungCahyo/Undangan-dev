import type { Metadata } from "next";
import { buildPublicTemplateSummaries } from "@/src/modules/invitations/template-summaries";
import { TemplatesGalleryClient } from "@/src/components/templates/TemplatesGalleryClient";
import { BRAND_NAME } from "@/src/config/brand";

export const metadata: Metadata = {
  title: `Koleksi Template Undangan Pernikahan — ${BRAND_NAME}`,
  description:
    "Jelajahi koleksi template undangan pernikahan digital siap pakai dengan RSVP, ucapan, kalender acara, dan PhotoBooth.",
};

export default function TemplatesPage() {
  return <TemplatesGalleryClient items={buildPublicTemplateSummaries()} />;
}

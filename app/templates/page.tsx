import type { Metadata } from "next";
import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";
import {
  TemplatesGalleryClient,
  type PublicTemplateSummary,
} from "@/src/components/templates/TemplatesGalleryClient";

import { getTemplateDesignSystemById } from "@/src/templates/registry";
import { BRAND_NAME } from "@/src/config/brand";

export const metadata: Metadata = {
  title: `Koleksi Template Undangan Pernikahan — ${BRAND_NAME}`,
  description:
    "Jelajahi koleksi template undangan pernikahan digital siap pakai dengan RSVP, ucapan, kalender acara, dan PhotoBooth.",
};

export default function TemplatesPage() {
  const items: PublicTemplateSummary[] = TEMPLATE_CATALOG.map((item) => {
    const ds = getTemplateDesignSystemById(item.key);
    return {
      key: item.key,
      slug: item.slug,
      label: item.label,
      tagline: item.tagline,
      description: item.description,
      category: item.category,
      tier: item.tier,
      theme: item.theme,
      previewImage: item.previewImage,
      highlights: item.highlights,
      displayPair: item.document.couple.displayPair,
      displayDate: item.document.wedding.displayDate,
      fontPairing: `${ds.typography.displayFontName} + ${ds.typography.bodyFontName}`,
      designVersion: ds.version,
    };
  });

  return <TemplatesGalleryClient items={items} />;
}

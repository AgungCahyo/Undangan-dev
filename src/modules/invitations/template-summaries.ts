import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";
import { getTemplateDesignSystemById } from "@/src/templates/registry";
import type { PublicTemplateSummary } from "@/src/components/templates/TemplateCatalogCard";

/**
 * Single server-side projection from TEMPLATE_CATALOG into lightweight summary items
 * shared by `/templates` and `/dashboard`.
 */
export function buildPublicTemplateSummaries(): PublicTemplateSummary[] {
  return TEMPLATE_CATALOG.map((item) => {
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
}

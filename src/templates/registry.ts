import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import type { ThemeName } from "@/src/data/theme";
import type {
  TemplateComponentOverrides,
  TemplateDesignSystem,
  TemplateId,
} from "./types";
import { botanicalSageTemplate } from "./botanical-sage";
import { botanicalSageComponents } from "./botanical-sage/components";
import { editorialGoldTemplate } from "./editorial-gold";
import { editorialGoldComponents } from "./editorial-gold/components";
import { minimalIvoryTemplate } from "./minimal-ivory";
import { minimalIvoryComponents } from "./minimal-ivory/components";
import { roseTerracottaTemplate } from "./rose-terracotta";
import { roseTerracottaComponents } from "./rose-terracotta/components";
import { coastalNavyTemplate } from "./coastal-navy";
import { coastalNavyComponents } from "./coastal-navy/components";
import { classicBurgundyTemplate } from "./classic-burgundy";
import { classicBurgundyComponents } from "./classic-burgundy/components";
import { classicSignatureTemplate } from "./classic-signature";
import { classicSignatureComponents } from "./classic-signature/components";
import { theHeritageTemplate } from "./the-heritage";
import { theHeritageComponents } from "./the-heritage/components";
import { theMagazineTemplate } from "./the-magazine";
import { theMagazineComponents } from "./the-magazine/components";
import { theGardenTemplate } from "./the-garden";
import { theGardenComponents } from "./the-garden/components";
import { theRivieraDesignSystem, theRivieraComponents } from "./the-riviera";
import { theLetterDesignSystem, theLetterComponents } from "./the-letter";
import { theAtelierDesignSystem, theAtelierComponents } from "./the-atelier";
import { theNoirDesignSystem, theNoirComponents } from "./the-noir";
import { theCelebrationDesignSystem, theCelebrationComponents } from "./the-celebration";

export const TEMPLATE_DESIGN_SYSTEMS: Record<TemplateId, TemplateDesignSystem> = {
  "botanical-sage": botanicalSageTemplate,
  "editorial-gold": editorialGoldTemplate,
  "minimal-ivory": minimalIvoryTemplate,
  "rose-terracotta": roseTerracottaTemplate,
  "coastal-navy": coastalNavyTemplate,
  "classic-burgundy": classicBurgundyTemplate,
  "classic-signature": classicSignatureTemplate,
  "the-heritage": theHeritageTemplate,
  "the-magazine": theMagazineTemplate,
  "the-garden": theGardenTemplate,
  "the-riviera": theRivieraDesignSystem,
  "the-letter": theLetterDesignSystem,
  "the-atelier": theAtelierDesignSystem,
  "the-noir": theNoirDesignSystem,
  "the-celebration": theCelebrationDesignSystem,
};

export const TEMPLATE_DESIGN_SYSTEM_LIST: readonly TemplateDesignSystem[] = [
  botanicalSageTemplate,
  editorialGoldTemplate,
  minimalIvoryTemplate,
  roseTerracottaTemplate,
  coastalNavyTemplate,
  classicBurgundyTemplate,
  classicSignatureTemplate,
  theHeritageTemplate,
  theMagazineTemplate,
  theGardenTemplate,
  theRivieraDesignSystem,
  theLetterDesignSystem,
  theAtelierDesignSystem,
  theNoirDesignSystem,
  theCelebrationDesignSystem,
];

const TEMPLATE_COMPONENT_BUNDLES: Record<TemplateId, TemplateComponentOverrides> = {
  "botanical-sage": botanicalSageComponents,
  "editorial-gold": editorialGoldComponents,
  "minimal-ivory": minimalIvoryComponents,
  "rose-terracotta": roseTerracottaComponents,
  "coastal-navy": coastalNavyComponents,
  "classic-burgundy": classicBurgundyComponents,
  "classic-signature": classicSignatureComponents,
  "the-heritage": theHeritageComponents,
  "the-magazine": theMagazineComponents,
  "the-garden": theGardenComponents,
  "the-riviera": theRivieraComponents,
  "the-letter": theLetterComponents,
  "the-atelier": theAtelierComponents,
  "the-noir": theNoirComponents,
  "the-celebration": theCelebrationComponents,
};

const THEME_FALLBACK_TEMPLATE_MAP: Partial<Record<ThemeName, TemplateId>> = {
  sage: "botanical-sage",
  gold: "editorial-gold",
  ivory: "minimal-ivory",
  "rose-gold": "rose-terracotta",
  navy: "coastal-navy",
  burgundy: "classic-burgundy",
};

export function isRegisteredTemplateId(id: string | undefined | null): id is TemplateId {
  if (!id) return false;
  return Object.prototype.hasOwnProperty.call(TEMPLATE_DESIGN_SYSTEMS, id);
}

export function getTemplateDesignSystemById(id: TemplateId): TemplateDesignSystem {
  return TEMPLATE_DESIGN_SYSTEMS[id];
}

/**
 * Resolves the independent design system for an `InvitationDocumentV1`.
 * Priority:
 * 1. Explicit `document.template.id` (for new & switched invitations).
 * 2. Legacy theme fallback (for historical documents saved before `template` metadata existed).
 * 3. Deterministic fallback to `editorial-gold`.
 */
export function resolveTemplateDesignSystem(
  document: Pick<InvitationDocumentV1, "template" | "theme">
): TemplateDesignSystem {
  const explicitId = document.template?.id?.trim().toLowerCase();
  if (isRegisteredTemplateId(explicitId)) {
    return TEMPLATE_DESIGN_SYSTEMS[explicitId];
  }
  const fallbackFromTheme = THEME_FALLBACK_TEMPLATE_MAP[document.theme.name];
  if (fallbackFromTheme) {
    return TEMPLATE_DESIGN_SYSTEMS[fallbackFromTheme];
  }
  return editorialGoldTemplate;
}

/**
 * Returns the complete independent 15-component React collection for the given
 * template ID, preserving identical `InvitationDocumentV1` data contracts.
 */
export function getTemplateComponentOverrides(
  templateId: TemplateId
): TemplateComponentOverrides {
  return TEMPLATE_COMPONENT_BUNDLES[templateId] ?? editorialGoldComponents;
}

/**
 * Safely switches an invitation document's independent template design system
 * while preserving 100% of couple content, events, story, gallery, RSVP, wishes,
 * and per-section Visual Studio style overrides.
 */
export function applyTemplateToDocument(
  doc: InvitationDocumentV1,
  targetTemplateId: TemplateId,
  options?: { syncThemePalette?: boolean; resetGlobalFonts?: boolean }
): InvitationDocumentV1 {
  const target = TEMPLATE_DESIGN_SYSTEMS[targetTemplateId];
  const syncThemePalette = options?.syncThemePalette ?? false;
  const resetGlobalFonts = options?.resetGlobalFonts ?? true;

  return {
    ...doc,
    template: {
      id: target.id,
      version: target.version,
    },
    theme: {
      ...doc.theme,
      name: syncThemePalette ? target.appearance.defaultTheme : doc.theme.name,
      fonts: resetGlobalFonts ? undefined : doc.theme.fonts,
    },
  };
}

import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import type { ThemeName } from "@/src/data/theme";
import type {
  TemplateComponentOverrides,
  TemplateDesignSystem,
  TemplateId,
} from "./types";
import { botanicalSageTemplate } from "./botanical-sage";
import { editorialGoldTemplate } from "./editorial-gold";
import { minimalIvoryTemplate } from "./minimal-ivory";
import { roseTerracottaTemplate } from "./rose-terracotta";
import { coastalNavyTemplate } from "./coastal-navy";
import { classicBurgundyTemplate } from "./classic-burgundy";
import { createTemplateCoupleComponent } from "./components/TemplateCouple";
import { createTemplateGalleryComponent } from "./components/TemplateGallery";
import { createTemplateEventsComponent } from "./components/TemplateEventDetails";
import { createTemplateClosingComponent } from "./components/TemplateClosing";

export const TEMPLATE_DESIGN_SYSTEMS: Record<TemplateId, TemplateDesignSystem> = {
  "botanical-sage": botanicalSageTemplate,
  "editorial-gold": editorialGoldTemplate,
  "minimal-ivory": minimalIvoryTemplate,
  "rose-terracotta": roseTerracottaTemplate,
  "coastal-navy": coastalNavyTemplate,
  "classic-burgundy": classicBurgundyTemplate,
};

export const TEMPLATE_DESIGN_SYSTEM_LIST: readonly TemplateDesignSystem[] = [
  botanicalSageTemplate,
  editorialGoldTemplate,
  minimalIvoryTemplate,
  roseTerracottaTemplate,
  coastalNavyTemplate,
  classicBurgundyTemplate,
];

const THEME_FALLBACK_TEMPLATE_MAP: Partial<Record<ThemeName, TemplateId>> = {
  sage: "botanical-sage",
  gold: "editorial-gold",
  ivory: "minimal-ivory",
  "rose-gold": "rose-terracotta",
  navy: "coastal-navy",
  burgundy: "classic-burgundy",
};

const COMPONENT_OVERRIDES_CACHE: Partial<Record<TemplateId, TemplateComponentOverrides>> = {};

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
 * Returns memoized template-specific React section component overrides wired to
 * the exact same canonical `InvitationDocumentV1` section props.
 */
export function getTemplateComponentOverrides(
  templateId: TemplateId
): TemplateComponentOverrides {
  const cached = COMPONENT_OVERRIDES_CACHE[templateId];
  if (cached) return cached;

  const tpl = TEMPLATE_DESIGN_SYSTEMS[templateId];
  const overrides: TemplateComponentOverrides = {
    couple: createTemplateCoupleComponent(tpl.layout.coupleVariant),
    gallery: createTemplateGalleryComponent(tpl.layout.galleryVariant),
    events: createTemplateEventsComponent(tpl.layout.eventsVariant),
    closing: createTemplateClosingComponent(tpl.layout.closingVariant),
  };
  COMPONENT_OVERRIDES_CACHE[templateId] = overrides;
  return overrides;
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

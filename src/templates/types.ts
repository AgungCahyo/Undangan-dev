import type { ComponentType } from "react";
import type { ThemeName } from "@/src/data/theme";
import type {
  CoverLayoutVariant,
  CoupleLayoutVariant,
  EventsLayoutVariant,
  GalleryLayoutVariant,
  StoryLayoutVariant,
} from "@/src/modules/invitations/schema";
import type {
  TemplateClosingProps,
  TemplateCountdownProps,
  TemplateCoupleProps,
  TemplateDigitalGiftProps,
  TemplateEventDetailsProps,
  TemplateFloatingBarProps,
  TemplateFooterProps,
  TemplateGalleryProps,
  TemplateImageBreakProps,
  TemplateOpeningProps,
  TemplateQuoteProps,
  TemplateRSVPProps,
  TemplateStoryProps,
  TemplateWishesProps,
} from "./shared/contracts";
import type { EditorViewport } from "@/src/modules/invitations/styles";
import type { InvitationRenderMode } from "@/src/context/InvitationRuntimeContext";

export type TemplateId =
  | "botanical-sage"
  | "editorial-gold"
  | "minimal-ivory"
  | "rose-terracotta"
  | "coastal-navy"
  | "classic-burgundy"
  | "classic-signature"
  | "the-heritage"
  | "the-magazine"
  | "the-garden"
  | "the-riviera"
  | "the-letter"
  | "the-atelier"
  | "the-noir"
  | "the-celebration";

export type TemplateArchetype =
  | "botanical"
  | "editorial"
  | "modern"
  | "romantic"
  | "gala"
  | "luxury"
  | "signature"
  | "heritage"
  | "magazine"
  | "garden"
  | "riviera"
  | "letter"
  | "atelier"
  | "noir"
  | "celebration";

export interface TemplateTypographyConfig {
  displayFontName: string;
  displayFontStack: string;
  namesFontStack?: string;
  namesLineHeight?: string;
  namesPaddingX?: string;
  bodyFontName: string;
  bodyFontStack: string;
  bodyLineHeight?: string;
  accentFontStack: string;
  headingTracking: string;
  headingWeight: number;
  eyebrowTracking: string;
  baseScale: string;
}

export interface TemplateSpacingTokens {
  sectionY: string;
  sectionYTablet: string;
  sectionYMobile: string;
  contentMax: string;
  proseMax: string;
  gutter: string;
}

export interface TemplateAppearanceTokens {
  defaultTheme: ThemeName;
  radiusFrame: string;
  radiusCard: string;
  radiusButton: string;
  borderHairline: string;
  surfaceTint: string;
  shadowCard: string;
}

export interface TemplateMotionConfig {
  easing: string;
  durationBase: string;
  durationFast: string;
  personality:
    | "flowing"
    | "editorial"
    | "crisp"
    | "tender"
    | "poised"
    | "stately"
    | "signature"
    | "heritage"
    | "magazine"
    | "garden"
    | "riviera"
    | "letter"
    | "atelier"
    | "noir"
    | "celebration";
}

export interface TemplateDecorationConfig {
  motif:
    | "leaf-arch"
    | "hairline-museum"
    | "architectural-grid"
    | "warm-frame"
    | "gala-rule"
    | "royal-double"
    | "wax-seal"
    | "engraved-stationery"
    | "editorial-masthead"
    | "herbarium-specimen"
    | "amalfi-postcard"
    | "love-letter"
    | "contemporary-exhibition"
    | "cinema-frame"
    | "party-poster";
  buttonStyle:
    | "pill-soft"
    | "underline-editorial"
    | "sharp-outline"
    | "soft-border"
    | "gala-bar"
    | "double-frame"
    | "hairline-seal"
    | "stationery-plate"
    | "editorial-index"
    | "specimen-tab"
    | "riviera-stamp"
    | "wax-envelope"
    | "poster-block"
    | "credits-block"
    | "ticket-block";
  dividerStyle:
    | "botanical"
    | "gradient-hairline"
    | "crisp-rule"
    | "dots"
    | "accent-bar"
    | "double-rule"
    | "ornament-hairline"
    | "engraved-flourish"
    | "masthead-rule"
    | "pressed-sprig"
    | "majolica-wave"
    | "ink-heart"
    | "exhibition-rule"
    | "film-rule"
    | "perforated-rule";
  imageTreatment: string;
}

export interface TemplateComponentOverrides {
  opening: ComponentType<TemplateOpeningProps>;
  couple: ComponentType<TemplateCoupleProps>;
  quote: ComponentType<TemplateQuoteProps>;
  events: ComponentType<TemplateEventDetailsProps>;
  countdown: ComponentType<TemplateCountdownProps>;
  imageBreak: ComponentType<TemplateImageBreakProps>;
  story: ComponentType<TemplateStoryProps>;
  gallery: ComponentType<TemplateGalleryProps>;
  rsvp: ComponentType<TemplateRSVPProps>;
  wishes: ComponentType<TemplateWishesProps>;
  digitalGift: ComponentType<TemplateDigitalGiftProps>;
  closing: ComponentType<TemplateClosingProps>;
  footer: ComponentType<TemplateFooterProps>;
  musicWidget: ComponentType;
  floatingBar: ComponentType<TemplateFloatingBarProps>;
}

export interface TemplateCapabilities {
  identitySummary: string;
  coverLayouts: { value: CoverLayoutVariant; label: string }[];
  coupleLayouts: { value: CoupleLayoutVariant; label: string }[];
  eventsLayouts: { value: EventsLayoutVariant; label: string }[];
  storyLayouts: { value: StoryLayoutVariant; label: string }[];
  galleryLayouts: { value: GalleryLayoutVariant; label: string }[];
  decorativeLabels: {
    cornerFrame: string;
    flourish: string;
    monogram: string;
  };
}

export interface TemplateDesignSystem {
  /** Canonical template identifier stored on `InvitationDocumentV1.template.id`. */
  id: TemplateId;
  /** Semantic version of the design system stylesheet & component contract. */
  version: string;
  /** Lifecycle state of this specific template version (archived versions remain renderable for pinned invitations). */
  versionStatus?: "active" | "archived";
  /** Visibility state in the public template catalog picker (soft-archive never deletes or breaks pinned invitations). */
  catalogStatus?: "active" | "archived";
  /** Unique CSS root class scoping ALL styles for this template (zero global leakage). */
  namespace: string;
  displayName: string;
  archetype: TemplateArchetype;
  category: "editorial" | "botanical" | "minimal" | "classic";
  tagline: string;
  description: string;
  typography: TemplateTypographyConfig;
  spacing: TemplateSpacingTokens;
  appearance: TemplateAppearanceTokens;
  motion: TemplateMotionConfig;
  decoration: TemplateDecorationConfig;
  /** Template-aware structural options recognized by Visual Studio inspectors. */
  capabilities?: TemplateCapabilities;
  /** Scoped layout tokens defining distinct section component architecture. */
  layout: {
    coupleVariant: TemplateArchetype;
    galleryVariant: TemplateArchetype;
    eventsVariant: TemplateArchetype;
    closingVariant: TemplateArchetype;
  };
  /** Base stylesheet strictly namespaced to `.${namespace}`. */
  baseCss: string;
  /** Responsive stylesheet supporting real `@media` and editor viewport preview. */
  responsiveCss: string;
}

export interface ScopedCssAuditResult {
  ok: boolean;
  violations: string[];
}

const FORBIDDEN_GLOBAL_SELECTOR_RE =
  /^(html|body|:root|\*|h[1-6]|p|a|button|input|select|textarea|section|article|main|header|footer|div|span|img)\b/i;

/**
 * Strips CSS comments and extracts selector headers from rule blocks, returning
 * any selector that is NOT strictly scoped under `.${namespace}` (or references
 * another `.kn-tpl-*` template namespace).
 */
export function assertCssIsStrictlyScoped(
  css: string,
  namespace: string
): ScopedCssAuditResult {
  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const violations: string[] = [];
  const nsPrefix = `.${namespace}`;
  const otherTplRe = /\.kn-tpl-[a-z0-9-]+/gi;

  // Reject forbidden global at-rules (including brace-less @import statements)
  if (/@import\b/i.test(cleaned)) {
    violations.push(`Forbidden global at-rule "@import" inside "${namespace}" stylesheet.`);
  }
  if (/@font-face\b/i.test(cleaned)) {
    violations.push(`Forbidden global at-rule "@font-face" inside "${namespace}" stylesheet.`);
  }

  // Check for cross-template namespace leakage anywhere in the stylesheet
  const referenced = cleaned.match(otherTplRe) ?? [];
  for (const ref of referenced) {
    if (ref !== nsPrefix) {
      violations.push(`Cross-template reference "${ref}" inside "${namespace}" stylesheet.`);
    }
  }

  // Recursive block scanner handling nested @media / @supports / @keyframes
  const scanBlocks = (source: string, insideKeyframes = false) => {
    let i = 0;
    while (i < source.length) {
      const openIdx = source.indexOf("{", i);
      if (openIdx === -1) break;

      const header = source.slice(i, openIdx).trim();

      // Match balanced braces
      let depth = 1;
      let cursor = openIdx + 1;
      while (cursor < source.length && depth > 0) {
        if (source[cursor] === "{") depth += 1;
        else if (source[cursor] === "}") depth -= 1;
        cursor += 1;
      }
      const body = source.slice(openIdx + 1, cursor - 1);
      i = cursor;

      if (!header) continue;

      if (header.startsWith("@keyframes")) {
        const kfName = header.replace(/^@keyframes\s+/, "").trim();
        if (!kfName.startsWith(`kn-${namespace}-`) && !kfName.startsWith(`${namespace}-`)) {
          violations.push(
            `Unscoped @keyframes "${kfName}" must start with "${namespace}-" or "kn-${namespace}-".`
          );
        }
        scanBlocks(body, true);
        continue;
      }

      if (header.startsWith("@media") || header.startsWith("@supports") || header.startsWith("@container")) {
        scanBlocks(body, false);
        continue;
      }

      if (header.startsWith("@font-face") || header.startsWith("@import")) {
        violations.push(`Forbidden global at-rule "${header}" inside template stylesheet.`);
        continue;
      }

      if (insideKeyframes) continue;

      const selectors = header
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      for (const sel of selectors) {
        const startsWithNamespace =
          sel === nsPrefix ||
          sel.startsWith(`${nsPrefix} `) ||
          sel.startsWith(`${nsPrefix}>`) ||
          sel.startsWith(`${nsPrefix}:`) ||
          sel.startsWith(`${nsPrefix}.`) ||
          sel.startsWith(`${nsPrefix}[`);

        if (!startsWithNamespace) {
          violations.push(`Unscoped selector "${sel}" must be prefixed with "${nsPrefix}".`);
          continue;
        }

        if (FORBIDDEN_GLOBAL_SELECTOR_RE.test(sel)) {
          violations.push(`Forbidden bare global selector "${sel}".`);
        }
      }
    }
  };

  scanBlocks(cleaned);

  return {
    ok: violations.length === 0,
    violations,
  };
}

/**
 * Emits template CSS tailored for either:
 * - `public`: real `@media` queries for tablet (`<=1024px`) and mobile (`<=640px`).
 * - `editor`: maps responsive rules to `[data-inv-viewport="tablet"|"mobile"]`
 *   so Visual Studio viewport toggles immediately reflect the template's exact
 *   breakpoint behavior regardless of desktop monitor width.
 */
export function buildTemplateStylesheet(
  template: Pick<TemplateDesignSystem, "id" | "version" | "namespace" | "baseCss" | "responsiveCss">,
  options: {
    mode: "public" | "editor";
    previewViewport?: EditorViewport;
    renderMode?: InvitationRenderMode;
  } = { mode: "public" }
): string {
  const header = `/* KalaNikah Template Design System: ${template.id}@${template.version} */`;
  const effectiveIsEditor =
    options.renderMode !== undefined ? options.renderMode === "editor" : options.mode === "editor";
  const editorFreezeRule = effectiveIsEditor
    ? `\n.${template.namespace}[data-inv-render-mode="editor"] *, .${template.namespace}[data-inv-render-mode="editor"] *::before, .${template.namespace}[data-inv-render-mode="editor"] *::after { animation: none !important; transition-delay: 0s !important; }`
    : "";

  if (options.mode === "editor") {
    const vp = options.previewViewport ?? "desktop";
    // Include base CSS always; responsive rules already contain `[data-inv-viewport="..."]`
    // hooks generated per template, plus ignore irrelevant @media queries when desktop is selected.
    if (vp === "desktop") {
      return `${header}\n${template.baseCss}${editorFreezeRule}`;
    }
    return `${header}\n${template.baseCss}\n${template.responsiveCss}${editorFreezeRule}`;
  }
  return `${header}\n${template.baseCss}\n${template.responsiveCss}${editorFreezeRule}`;
}

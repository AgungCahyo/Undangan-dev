import type { CSSProperties } from "react";
import type {
  FontFamilyToken,
  InvitationDocumentV1,
  InvitationSection,
  MediaStyleData,
  SectionStyleFields,
} from "./schema";

export type EditorViewport = "desktop" | "tablet" | "mobile";

export const VIEWPORT_WIDTH_PX: Record<EditorViewport, number> = {
  desktop: 1280,
  tablet: 768,
  mobile: 390,
};

export const FONT_FAMILY_OPTIONS: ReadonlyArray<{
  value: FontFamilyToken;
  label: string;
  cssValue: string | null;
}> = [
  { value: "default", label: "Bawaan Tema", cssValue: null },
  {
    value: "display",
    label: "Cormorant Garamond (Editorial)",
    cssValue: 'var(--font-cormorant), Georgia, "Times New Roman", serif',
  },
  {
    value: "body",
    label: "DM Sans (Modern Bersih)",
    cssValue: "var(--font-dm-sans), system-ui, sans-serif",
  },
  {
    value: "playfair",
    label: "Playfair Display (Romantis)",
    cssValue: 'var(--font-playfair), Georgia, "Times New Roman", serif',
  },
  {
    value: "cinzel",
    label: "Cinzel (Formal Seremonial)",
    cssValue: 'var(--font-cinzel), Georgia, "Times New Roman", serif',
  },
  {
    value: "jakarta",
    label: "Plus Jakarta Sans (Arsitektural)",
    cssValue: "var(--font-jakarta), system-ui, sans-serif",
  },
  {
    value: "lora",
    label: "Lora (Botanical Hangat)",
    cssValue: 'var(--font-lora), Georgia, "Times New Roman", serif',
  },
  {
    value: "calligraphy",
    label: "Symphonie Calligraphy",
    cssValue: '"SymphonieCalligraphy", cursive',
  },
  {
    value: "molani",
    label: "Molani Script",
    cssValue: '"Molani", cursive',
  },
  {
    value: "maellen",
    label: "Maellen Signature",
    cssValue: '"Maellen", cursive',
  },
  {
    value: "serif",
    label: "Serif Klasik (Georgia)",
    cssValue: 'Georgia, "Times New Roman", serif',
  },
  {
    value: "sans",
    label: "Sans-Serif Sistem",
    cssValue: "system-ui, -apple-system, sans-serif",
  },
  {
    value: "mono",
    label: "Monospace",
    cssValue: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  },
];

export const GLOBAL_DISPLAY_FONT_PRESETS: ReadonlyArray<{
  label: string;
  value: string;
}> = [
  {
    label: "Cormorant Garamond (Editorial)",
    value: 'var(--font-cormorant), Georgia, "Times New Roman", serif',
  },
  {
    label: "Playfair Display (Romantis / Mewah)",
    value: 'var(--font-playfair), Georgia, "Times New Roman", serif',
  },
  {
    label: "Cinzel (Formal Seremonial)",
    value: 'var(--font-cinzel), Georgia, "Times New Roman", serif',
  },
  {
    label: "Plus Jakarta Sans (Minimalis Modern)",
    value: "var(--font-jakarta), system-ui, sans-serif",
  },
  {
    label: "Lora (Botanical Lembut)",
    value: 'var(--font-lora), Georgia, "Times New Roman", serif',
  },
  { label: "Georgia Klasik", value: 'Georgia, "Times New Roman", serif' },
  { label: "Symphonie Calligraphy", value: '"SymphonieCalligraphy", cursive' },
  { label: "Molani Script", value: '"Molani", cursive' },
  { label: "Maellen Signature", value: '"Maellen", cursive' },
  { label: "DM Sans Modern", value: "var(--font-dm-sans), system-ui, sans-serif" },
];

export const GLOBAL_BODY_FONT_PRESETS: ReadonlyArray<{
  label: string;
  value: string;
}> = [
  {
    label: "DM Sans (Modern Bersih)",
    value: "var(--font-dm-sans), system-ui, sans-serif",
  },
  {
    label: "Plus Jakarta Sans (Kontemporer)",
    value: "var(--font-jakarta), system-ui, sans-serif",
  },
  {
    label: "Lora (Serif Lembut)",
    value: 'var(--font-lora), Georgia, "Times New Roman", serif',
  },
  { label: "System Sans-Serif", value: "system-ui, -apple-system, sans-serif" },
  {
    label: "Cormorant Garamond (Serif)",
    value: 'var(--font-cormorant), Georgia, "Times New Roman", serif',
  },
  { label: "Georgia", value: 'Georgia, "Times New Roman", serif' },
];

export const GRADIENT_PRESETS: ReadonlyArray<{ label: string; value: string }> = [
  {
    label: "Fajar Hangat",
    value: "linear-gradient(135deg, #fdf6ec 0%, #f2e4d3 100%)",
  },
  {
    label: "Embun Sage",
    value: "linear-gradient(135deg, #f3f6f1 0%, #dce4d6 100%)",
  },
  {
    label: "Mawar Lembut",
    value: "linear-gradient(135deg, #fcf2f4 0%, #edd8dd 100%)",
  },
  {
    label: "Senja Terracotta",
    value: "linear-gradient(180deg, #f9eee6 0%, #ecd6c6 100%)",
  },
  {
    label: "Langit Pastel",
    value: "linear-gradient(135deg, #f0f4f8 0%, #d8e3ed 100%)",
  },
  {
    label: "Malam Elegan",
    value: "linear-gradient(135deg, #272320 0%, #3d352e 100%)",
  },
];

export const TEXT_SHADOW_MAP: Record<NonNullable<SectionStyleFields["textShadow"]>, string> = {
  none: "none",
  soft: "0 1px 6px rgba(0, 0, 0, 0.18)",
  crisp: "0 2px 4px rgba(0, 0, 0, 0.45)",
  glow: "0 0 14px rgba(255, 255, 255, 0.65)",
};

export const BOX_SHADOW_MAP: Record<NonNullable<SectionStyleFields["shadow"]>, string> = {
  none: "none",
  sm: "0 2px 8px rgba(0, 0, 0, 0.06)",
  md: "0 10px 28px rgba(0, 0, 0, 0.10)",
  lg: "0 20px 52px rgba(0, 0, 0, 0.16)",
};

const CONTENT_WIDTH_MAP: Record<NonNullable<SectionStyleFields["contentWidth"]>, string> = {
  narrow: "42rem",
  normal: "56rem",
  wide: "72rem",
  full: "100%",
};

export function resolveFontFamilyCss(token?: FontFamilyToken): string | null {
  if (!token || token === "default") return null;
  return FONT_FAMILY_OPTIONS.find((opt) => opt.value === token)?.cssValue ?? null;
}

/**
 * Resolves effective style fields for a given viewport using CSS-like cascading:
 * desktop base -> tablet override (for tablet & mobile) -> mobile override (for mobile).
 */
export function resolveEffectiveSectionStyle(
  section: InvitationSection,
  viewport: EditorViewport
): SectionStyleFields {
  const base: SectionStyleFields = { ...(section.style ?? {}) };
  if (viewport === "desktop") return base;

  const tablet = section.responsive?.tablet;
  if (tablet) {
    Object.assign(base, stripUndefined(tablet));
  }
  if (viewport === "tablet") return base;

  const mobile = section.responsive?.mobile;
  if (mobile) {
    Object.assign(base, stripUndefined(mobile));
  }
  return base;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k as keyof T] = v as T[keyof T];
    }
  }
  return out;
}

export function getViewportStyleLayer(
  section: InvitationSection,
  viewport: EditorViewport
): SectionStyleFields {
  if (viewport === "desktop") return section.style ?? {};
  return section.responsive?.[viewport] ?? {};
}

export function getStyleOverrideKeys(
  section: InvitationSection,
  viewport: EditorViewport
): Array<keyof SectionStyleFields> {
  const layer = getViewportStyleLayer(section, viewport);
  return (Object.keys(layer) as Array<keyof SectionStyleFields>).filter(
    (k) => layer[k] !== undefined
  );
}

export function isSectionHiddenOnViewport(
  section: InvitationSection,
  viewport: EditorViewport
): boolean {
  if (!section.visible) return true;
  return Boolean(section.responsive?.hiddenOn?.[viewport]);
}

export function sectionHasOverlay(
  section: InvitationSection,
  viewport: EditorViewport = "desktop"
): boolean {
  const effective = resolveEffectiveSectionStyle(section, viewport);
  return Boolean(effective.overlayOpacity && effective.overlayOpacity > 0);
}

export function buildMediaStyleCss(mediaStyle?: MediaStyleData): {
  imgStyle: CSSProperties;
  containerStyle: CSSProperties;
  hasAspectOverride: boolean;
} {
  if (!mediaStyle) {
    return { imgStyle: {}, containerStyle: {}, hasAspectOverride: false };
  }

  const filterParts: string[] = [];
  if (mediaStyle.brightness !== undefined && mediaStyle.brightness !== 1) {
    filterParts.push(`brightness(${mediaStyle.brightness})`);
  }
  if (mediaStyle.contrast !== undefined && mediaStyle.contrast !== 1) {
    filterParts.push(`contrast(${mediaStyle.contrast})`);
  }
  if (mediaStyle.saturate !== undefined && mediaStyle.saturate !== 1) {
    filterParts.push(`saturate(${mediaStyle.saturate})`);
  }

  const imgStyle: CSSProperties = {};
  if (mediaStyle.objectFit) imgStyle.objectFit = mediaStyle.objectFit;
  if (mediaStyle.objectPosition) imgStyle.objectPosition = mediaStyle.objectPosition;
  if (filterParts.length > 0) imgStyle.filter = filterParts.join(" ");
  const transformParts: string[] = [];
  if (mediaStyle.scale !== undefined && mediaStyle.scale !== 1) {
    transformParts.push(`scale(${mediaStyle.scale})`);
  }
  if (mediaStyle.rotate !== undefined && mediaStyle.rotate !== 0) {
    transformParts.push(`rotate(${mediaStyle.rotate}deg)`);
  }
  if (transformParts.length > 0) {
    imgStyle.transform = transformParts.join(" ");
    imgStyle.transformOrigin = mediaStyle.objectPosition || "center";
  }
  if (mediaStyle.opacity !== undefined && mediaStyle.opacity < 1) {
    imgStyle.opacity = mediaStyle.opacity;
  }

  const containerStyle: CSSProperties = {};
  const hasAspectOverride = Boolean(
    mediaStyle.aspectRatio && mediaStyle.aspectRatio !== "auto"
  );
  if (hasAspectOverride && mediaStyle.aspectRatio) {
    containerStyle.aspectRatio = mediaStyle.aspectRatio.replace("/", " / ");
  }
  if (mediaStyle.borderRadius !== undefined && mediaStyle.borderRadius > 0) {
    containerStyle.borderRadius = `${mediaStyle.borderRadius}px`;
    containerStyle.overflow = "hidden";
  }
  if (
    (mediaStyle.scale !== undefined && mediaStyle.scale > 1) ||
    (mediaStyle.rotate !== undefined && mediaStyle.rotate !== 0)
  ) {
    containerStyle.overflow = "hidden";
  }
  if (mediaStyle.borderWidth !== undefined && mediaStyle.borderWidth > 0) {
    const safeBorderColor =
      (mediaStyle.borderColor ? sanitizeColorForCss(mediaStyle.borderColor) : null) ??
      "var(--border)";
    containerStyle.border = `${mediaStyle.borderWidth}px solid ${safeBorderColor}`;
  }

  return { imgStyle, containerStyle, hasAspectOverride };
}

function escapeAttrValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function sanitizeSafeUrlForCss(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (!/^(https?:\/\/|\/(?!\/))/i.test(trimmed)) return null;
  if (/["'()\\;\n\r]/.test(trimmed)) return null;
  return trimmed;
}

export function sanitizeColorForCss(value: string): string | null {
  const trimmed = value.trim();
  if (
    /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*[\d.\s,/%]+\)|hsla?\(\s*[\d.\s,/%deg]+\)|transparent|inherit|currentColor|var\(--[a-zA-Z0-9_-]+\))$/.test(
      trimmed
    )
  ) {
    return trimmed;
  }
  return null;
}

export function sanitizeGradientForCss(value: string): string | null {
  const trimmed = value.trim();
  if (
    /^(linear|radial)-gradient\(\s*[a-zA-Z0-9\s.,#%()/-]+\)$/.test(trimmed) &&
    !/url\s*\(/i.test(trimmed) &&
    !/[;{}]/.test(trimmed)
  ) {
    return trimmed;
  }
  return null;
}

function buildStyleRuleBlocks(
  selector: string,
  style: SectionStyleFields
): string[] {
  const rules: string[] = [];
  const rootDecls: string[] = [];
  const sectionResetDecls: string[] = [];
  const typographyDecls: string[] = [];
  const bodySizeDecls: string[] = [];
  const headingSizeDecls: string[] = [];
  const subheadingSizeDecls: string[] = [];
  const proseWidthDecls: string[] = [];
  const contentDecls: string[] = [];
  const overlayDecls: string[] = [];

  // Background & Appearance
  const bgColor = style.backgroundColor
    ? sanitizeColorForCss(style.backgroundColor)
    : null;
  const bgGrad = style.backgroundGradient
    ? sanitizeGradientForCss(style.backgroundGradient)
    : null;
  const bgImg = style.backgroundImage
    ? sanitizeSafeUrlForCss(style.backgroundImage)
    : null;

  if (bgColor) {
    rootDecls.push(`background-color: ${bgColor}`);
    sectionResetDecls.push("background-color: transparent");
  }
  if (bgImg && bgGrad) {
    rootDecls.push(`background-image: ${bgGrad}, url("${bgImg}")`);
    rootDecls.push(`background-size: ${style.backgroundSize ?? "cover"}`);
    rootDecls.push(`background-position: ${style.backgroundPosition ?? "center"}`);
    rootDecls.push("background-repeat: no-repeat");
    sectionResetDecls.push("background-color: transparent");
    sectionResetDecls.push("background-image: none");
  } else if (bgImg) {
    rootDecls.push(`background-image: url("${bgImg}")`);
    rootDecls.push(`background-size: ${style.backgroundSize ?? "cover"}`);
    rootDecls.push(`background-position: ${style.backgroundPosition ?? "center"}`);
    rootDecls.push("background-repeat: no-repeat");
    sectionResetDecls.push("background-color: transparent");
    sectionResetDecls.push("background-image: none");
  } else if (bgGrad) {
    rootDecls.push(`background-image: ${bgGrad}`);
    sectionResetDecls.push("background-color: transparent");
    sectionResetDecls.push("background-image: none");
  }

  if (style.opacity !== undefined) {
    rootDecls.push(`opacity: ${style.opacity}`);
  }
  if (style.borderWidth !== undefined && style.borderWidth > 0) {
    const bStyle = style.borderStyle && style.borderStyle !== "none" ? style.borderStyle : "solid";
    const bColor =
      (style.borderColor ? sanitizeColorForCss(style.borderColor) : null) ?? "var(--border)";
    rootDecls.push(`border: ${style.borderWidth}px ${bStyle} ${bColor}`);
  } else if (style.borderStyle === "none") {
    rootDecls.push("border: none");
  }
  if (style.borderRadius !== undefined) {
    rootDecls.push(`border-radius: ${style.borderRadius}px`);
    if (style.borderRadius > 0 && !style.overflow) {
      rootDecls.push("overflow: hidden");
    }
  }
  if (style.shadow !== undefined) {
    rootDecls.push(`box-shadow: ${BOX_SHADOW_MAP[style.shadow]}`);
  }

  // Filters
  const filters: string[] = [];
  if (style.filterBrightness !== undefined && style.filterBrightness !== 1) {
    filters.push(`brightness(${style.filterBrightness})`);
  }
  if (style.filterContrast !== undefined && style.filterContrast !== 1) {
    filters.push(`contrast(${style.filterContrast})`);
  }
  if (style.filterSaturate !== undefined && style.filterSaturate !== 1) {
    filters.push(`saturate(${style.filterSaturate})`);
  }
  if (style.filterGrayscale !== undefined && style.filterGrayscale > 0) {
    filters.push(`grayscale(${style.filterGrayscale})`);
  }
  if (filters.length > 0) {
    rootDecls.push(`filter: ${filters.join(" ")}`);
  }

  // Layout & Spacing
  if (style.minHeight !== undefined) {
    rootDecls.push(`min-height: ${style.minHeight}px`);
    rootDecls.push("display: flex");
    rootDecls.push("flex-direction: column");
  }
  if (style.maxHeight !== undefined) {
    rootDecls.push(`max-height: ${style.maxHeight}px`);
    if (!style.overflow) {
      rootDecls.push("overflow: auto");
    }
  }
  if (style.verticalAlign !== undefined) {
    const alignMap = { start: "flex-start", center: "center", end: "flex-end" } as const;
    if (style.minHeight === undefined) {
      rootDecls.push("display: flex");
      rootDecls.push("flex-direction: column");
    }
    rootDecls.push(`justify-content: ${alignMap[style.verticalAlign]}`);
    rules.push(
      `${selector} > [data-inv-content] { width: 100%; display: flex; flex-direction: column; justify-content: ${alignMap[style.verticalAlign]}; flex: 1 1 auto; }`
    );
  }
  if (style.marginTop !== undefined) {
    rootDecls.push(`margin-top: ${style.marginTop}px`);
  }
  if (style.marginBottom !== undefined) {
    rootDecls.push(`margin-bottom: ${style.marginBottom}px`);
  }
  if (style.overflow !== undefined) {
    rootDecls.push(`overflow: ${style.overflow}`);
  }

  if (style.paddingTop !== undefined) {
    sectionResetDecls.push(`padding-top: ${style.paddingTop}px !important`);
  }
  if (style.paddingBottom !== undefined) {
    sectionResetDecls.push(`padding-bottom: ${style.paddingBottom}px !important`);
  }
  if (style.paddingX !== undefined) {
    sectionResetDecls.push(`padding-left: ${style.paddingX}px !important`);
    sectionResetDecls.push(`padding-right: ${style.paddingX}px !important`);
  }
  if (style.contentWidth !== undefined) {
    contentDecls.push(`max-width: ${CONTENT_WIDTH_MAP[style.contentWidth]} !important`);
  }
  if (style.contentGap !== undefined) {
    contentDecls.push(`gap: ${style.contentGap}px !important`);
    contentDecls.push(`row-gap: ${style.contentGap}px !important`);
  }
  if (style.contentAlign !== undefined) {
    const alignItemsMap = { start: "flex-start", center: "center", end: "flex-end" } as const;
    const textAlignMap = { start: "left", center: "center", end: "right" } as const;
    contentDecls.push(`align-items: ${alignItemsMap[style.contentAlign]}`);
    contentDecls.push(`justify-items: ${style.contentAlign}`);
    if (style.textAlign === undefined) {
      rootDecls.push(`text-align: ${textAlignMap[style.contentAlign]}`);
    }
  }

  // Overlay layer
  if (style.overlayOpacity !== undefined) {
    const oColor =
      (style.overlayColor ? sanitizeColorForCss(style.overlayColor) : null) ?? "#1a1512";
    overlayDecls.push(`background-color: ${oColor}`);
    overlayDecls.push(`opacity: ${style.overlayOpacity}`);
  }

  // Typography (preserve heading-to-body ratio when overriding fontSize)
  const ff = resolveFontFamilyCss(style.fontFamily);
  if (ff) {
    rootDecls.push(`font-family: ${ff}`);
    typographyDecls.push(`font-family: ${ff} !important`);
  }
  if (style.fontSize !== undefined) {
    rootDecls.push(`font-size: ${style.fontSize}px`);
    bodySizeDecls.push(`font-size: ${style.fontSize}px`);
    headingSizeDecls.push(`font-size: ${Math.max(style.fontSize, Math.round(style.fontSize * 1.85))}px`);
    subheadingSizeDecls.push(`font-size: ${Math.max(style.fontSize, Math.round(style.fontSize * 1.3))}px`);
  }
  if (style.fontWeight !== undefined) {
    rootDecls.push(`font-weight: ${style.fontWeight}`);
    typographyDecls.push(`font-weight: ${style.fontWeight}`);
  }
  if (style.lineHeight !== undefined) {
    rootDecls.push(`line-height: ${style.lineHeight}`);
    typographyDecls.push(`line-height: ${style.lineHeight}`);
  }
  if (style.letterSpacing !== undefined) {
    rootDecls.push(`letter-spacing: ${style.letterSpacing}em`);
    typographyDecls.push(`letter-spacing: ${style.letterSpacing}em`);
  }
  if (style.textAlign !== undefined) {
    rootDecls.push(`text-align: ${style.textAlign}`);
    typographyDecls.push(`text-align: ${style.textAlign}`);
  }
  if (style.textTransform !== undefined) {
    rootDecls.push(`text-transform: ${style.textTransform}`);
    typographyDecls.push(`text-transform: ${style.textTransform}`);
  }
  if (style.textDecoration !== undefined) {
    rootDecls.push(`text-decoration: ${style.textDecoration}`);
    typographyDecls.push(`text-decoration: ${style.textDecoration}`);
  }
  const tColor = style.textColor ? sanitizeColorForCss(style.textColor) : null;
  if (tColor) {
    rootDecls.push(`color: ${tColor}`);
    rootDecls.push(`--text-primary: ${tColor}`);
    rootDecls.push(`--text-secondary: ${tColor}`);
    rootDecls.push(`--text-tertiary: ${tColor}`);
    typographyDecls.push(`color: ${tColor}`);
  }
  if (style.textShadow !== undefined) {
    rootDecls.push(`text-shadow: ${TEXT_SHADOW_MAP[style.textShadow]}`);
    typographyDecls.push(`text-shadow: ${TEXT_SHADOW_MAP[style.textShadow]}`);
  }
  if (style.textMaxWidth !== undefined) {
    proseWidthDecls.push(`max-width: ${style.textMaxWidth}px`);
    if (style.textAlign === "left") {
      proseWidthDecls.push("margin-left: 0; margin-right: auto");
    } else if (style.textAlign === "right") {
      proseWidthDecls.push("margin-left: auto; margin-right: 0");
    } else {
      proseWidthDecls.push("margin-left: auto; margin-right: auto");
    }
  }

  if (rootDecls.length > 0) {
    rules.push(`${selector} { ${rootDecls.join("; ")}; }`);
  }
  if (sectionResetDecls.length > 0) {
    rules.push(`${selector} > [data-inv-content] > section { ${sectionResetDecls.join("; ")}; }`);
  }
  if (contentDecls.length > 0) {
    rules.push(
      `${selector} .section-inner, ${selector} > [data-inv-content] > section > div { ${contentDecls.join("; ")}; }`
    );
  }
  if (typographyDecls.length > 0) {
    rules.push(
      `${selector} > [data-inv-content] h1, ${selector} > [data-inv-content] h2, ${selector} > [data-inv-content] h3, ${selector} > [data-inv-content] .display-heading, ${selector} > [data-inv-content] .eyebrow, ${selector} > [data-inv-content] .prose-editorial, ${selector} > [data-inv-content] p, ${selector} > [data-inv-content] blockquote { ${typographyDecls.join("; ")}; }`
    );
  }
  if (bodySizeDecls.length > 0) {
    rules.push(
      `${selector} > [data-inv-content] p:not(.eyebrow), ${selector} > [data-inv-content] .prose-editorial, ${selector} > [data-inv-content] blockquote, ${selector} > [data-inv-content] li { ${bodySizeDecls.join("; ")}; }`
    );
  }
  if (headingSizeDecls.length > 0) {
    rules.push(
      `${selector} > [data-inv-content] h1, ${selector} > [data-inv-content] h2, ${selector} > [data-inv-content] .display-heading { ${headingSizeDecls.join("; ")}; }`
    );
  }
  if (subheadingSizeDecls.length > 0) {
    rules.push(`${selector} > [data-inv-content] h3 { ${subheadingSizeDecls.join("; ")}; }`);
  }
  if (proseWidthDecls.length > 0) {
    rules.push(
      `${selector} > [data-inv-content] .prose-editorial, ${selector} > [data-inv-content] blockquote, ${selector} > [data-inv-content] p:not(.eyebrow) { ${proseWidthDecls.join("; ")}; }`
    );
  }
  if (overlayDecls.length > 0) {
    rules.push(`${selector} > [data-inv-overlay] { ${overlayDecls.join("; ")}; }`);
  }

  return rules;
}

/**
 * Generates deterministic, sanitized CSS scoped to `[data-inv-scope="<scopeId>"]`.
 * - In public mode (`mode="public"`), emits responsive `@media` queries for tablet & mobile.
 * - In editor mode (`mode="editor"`), resolves effective styles for `previewViewport`
 *   directly so toggling Desktop / Tablet / Mobile in the studio toolbar previews
 *   exact breakpoint overrides immediately regardless of monitor width.
 */
export function buildDocumentSectionStylesheet(
  doc: InvitationDocumentV1,
  options: {
    scopeId: string;
    mode: "public" | "editor";
    previewViewport?: EditorViewport;
  }
): string {
  const scopeSel = `[data-inv-scope="${escapeAttrValue(options.scopeId)}"]`;
  const simulatedViewport =
    options.mode === "public" &&
    options.previewViewport &&
    options.previewViewport !== "desktop"
      ? options.previewViewport
      : null;
  const desktopRules: string[] = [];
  const tabletRules: string[] = [];
  const mobileRules: string[] = [];

  for (const section of doc.sections) {
    const attrEscapedId = escapeAttrValue(section.id);
    const secSel = `${scopeSel} [data-inv-sec="${attrEscapedId}"]`;
    const simTabletSel = `${scopeSel}[data-inv-viewport="tablet"] [data-inv-sec="${attrEscapedId}"]`;
    const simMobileSel = `${scopeSel}[data-inv-viewport="mobile"] [data-inv-sec="${attrEscapedId}"]`;

    if (options.mode === "editor") {
      const vp = options.previewViewport ?? "desktop";
      const effective = resolveEffectiveSectionStyle(section, vp);
      desktopRules.push(...buildStyleRuleBlocks(secSel, effective));
    } else if (simulatedViewport === "tablet") {
      const effective = resolveEffectiveSectionStyle(section, "tablet");
      desktopRules.push(...buildStyleRuleBlocks(simTabletSel, effective));
      if (section.responsive?.hiddenOn?.tablet) {
        desktopRules.push(`${simTabletSel} { display: none !important; }`);
      }
    } else if (simulatedViewport === "mobile") {
      const effective = resolveEffectiveSectionStyle(section, "mobile");
      desktopRules.push(...buildStyleRuleBlocks(simMobileSel, effective));
      if (section.responsive?.hiddenOn?.mobile) {
        desktopRules.push(`${simMobileSel} { display: none !important; }`);
      }
    } else {
      if (section.style) {
        desktopRules.push(...buildStyleRuleBlocks(secSel, section.style));
      }
      if (section.responsive?.tablet) {
        tabletRules.push(...buildStyleRuleBlocks(secSel, section.responsive.tablet));
      }
      if (section.responsive?.mobile) {
        mobileRules.push(...buildStyleRuleBlocks(secSel, section.responsive.mobile));
      }

      const hiddenOn = section.responsive?.hiddenOn;
      if (hiddenOn?.desktop) {
        desktopRules.push(`@media (min-width: 1025px) { ${secSel} { display: none !important; } }`);
      }
      if (hiddenOn?.tablet) {
        desktopRules.push(
          `@media (min-width: 641px) and (max-width: 1024px) { ${secSel} { display: none !important; } }`
        );
      }
      if (hiddenOn?.mobile) {
        mobileRules.push(`${secSel} { display: none !important; }`);
      }
    }
  }

  const chunks: string[] = [...desktopRules];
  if (options.mode === "public" && !simulatedViewport) {
    if (tabletRules.length > 0) {
      chunks.push(`@media (max-width: 1024px) {\n${tabletRules.join("\n")}\n}`);
    }
    if (mobileRules.length > 0) {
      chunks.push(`@media (max-width: 640px) {\n${mobileRules.join("\n")}\n}`);
    }
  }

  return chunks.join("\n");
}

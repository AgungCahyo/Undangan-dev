"use client";

import { useState, type CSSProperties, type MouseEvent } from "react";
import {
  Calendar,
  Camera,
  Flower2,
  Gem,
  Gift,
  Heart,
  Lock,
  MapPin,
  Music,
  Sparkles,
  Star,
} from "lucide-react";
import { Flourish } from "@/src/components/ui/Flourish";
import { CornerFrame } from "@/src/components/ui/CornerFrame";
import { isSafeHttpOrRelativeUrl } from "@/src/lib/validation/public-inputs";
import type {
  CustomElementCommonStyle,
  CustomElementNode,
  CustomGroupElement,
  CustomIconName,
  CustomLeafElement,
  CustomOrnamentKind,
  CustomSectionData,
} from "@/src/modules/invitations/schema";
import {
  BOX_SHADOW_MAP,
  TEXT_SHADOW_MAP,
  buildMediaStyleCss,
  resolveFontFamilyCss,
  sanitizeColorForCss,
  sanitizeGradientForCss,
} from "@/src/modules/invitations/styles";

export interface CustomSectionEditorProps {
  isEditor: boolean;
  selectedElementId?: string | null;
  selectedElementIds?: string[];
  onSelectElement?: (
    sectionId: string,
    elementId: string,
    additive: boolean
  ) => void;
  onUpdateTextElement?: (
    sectionId: string,
    elementId: string,
    nextText: string
  ) => void;
  onElementContextMenu?: (
    e: MouseEvent,
    sectionId: string,
    elementId: string
  ) => void;
}

export interface CustomSectionProps {
  sectionId: string;
  sectionLabel?: string;
  layoutMode: CustomSectionData["props"]["layoutMode"];
  columns: number;
  gap: number;
  alignItems: CustomSectionData["props"]["alignItems"];
  elements: CustomElementNode[];
  editorProps?: CustomSectionEditorProps;
}

const ALIGN_CLASS_MAP: Record<CustomSectionProps["alignItems"], string> = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
};

const JUSTIFY_CLASS_MAP: Record<CustomGroupElement["justifyContent"], string> = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  between: "justify-between",
};

const ALIGN_SELF_MAP: Record<
  NonNullable<CustomElementCommonStyle["alignSelf"]>,
  CSSProperties["alignSelf"]
> = {
  auto: "auto",
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch",
};

const KIND_LABEL_MAP: Record<CustomElementNode["kind"], string> = {
  text: "Teks",
  image: "Foto",
  button: "Tombol",
  divider: "Garis",
  shape: "Bentuk",
  icon: "Ikon",
  ornament: "Ornamen",
  group: "Grup",
};

function buildCommonElementStyle(style?: CustomElementCommonStyle): CSSProperties {
  if (!style) return {};
  const css: CSSProperties = {};

  const fontCss = resolveFontFamilyCss(style.fontFamily);
  if (fontCss) css.fontFamily = fontCss;
  if (style.fontSize !== undefined) css.fontSize = `${style.fontSize}px`;
  if (style.fontWeight) css.fontWeight = style.fontWeight;
  if (style.lineHeight !== undefined) css.lineHeight = style.lineHeight;
  if (style.letterSpacing !== undefined) css.letterSpacing = `${style.letterSpacing}em`;
  if (style.textAlign) css.textAlign = style.textAlign;
  if (style.textTransform) css.textTransform = style.textTransform;
  if (style.textDecoration) css.textDecoration = style.textDecoration;

  const textColor = style.textColor ? sanitizeColorForCss(style.textColor) : null;
  if (textColor) css.color = textColor;
  if (style.textShadow && style.textShadow !== "none") {
    css.textShadow = TEXT_SHADOW_MAP[style.textShadow];
  }

  const bgColor = style.backgroundColor
    ? sanitizeColorForCss(style.backgroundColor)
    : null;
  const bgGrad = style.backgroundGradient
    ? sanitizeGradientForCss(style.backgroundGradient)
    : null;
  if (bgGrad) {
    css.backgroundImage = bgGrad;
  } else if (bgColor) {
    css.backgroundColor = bgColor;
  }

  const borderStyle = style.borderStyle;
  const borderWidth = style.borderWidth;
  if (borderStyle === "none") {
    css.borderStyle = "none";
  } else if (borderWidth !== undefined && borderWidth > 0) {
    const safeBorderColor =
      (style.borderColor ? sanitizeColorForCss(style.borderColor) : null) ??
      "var(--border)";
    css.borderWidth = `${borderWidth}px`;
    css.borderStyle = borderStyle ?? "solid";
    css.borderColor = safeBorderColor;
  }

  if (style.borderRadius !== undefined) {
    css.borderRadius = `${style.borderRadius}px`;
  }
  if (style.shadow && style.shadow !== "none") {
    css.boxShadow = BOX_SHADOW_MAP[style.shadow];
  }
  if (style.opacity !== undefined) {
    css.opacity = style.opacity;
  }
  if (style.widthPct !== undefined) {
    css.width = `${style.widthPct}%`;
  }
  if (style.maxWidth !== undefined) {
    css.maxWidth = `${style.maxWidth}px`;
  }
  if (style.minHeight !== undefined) {
    css.minHeight = `${style.minHeight}px`;
  }
  if (style.paddingX !== undefined) {
    css.paddingLeft = `${style.paddingX}px`;
    css.paddingRight = `${style.paddingX}px`;
  }
  if (style.paddingY !== undefined) {
    css.paddingTop = `${style.paddingY}px`;
    css.paddingBottom = `${style.paddingY}px`;
  }
  if (style.alignSelf) {
    css.alignSelf = ALIGN_SELF_MAP[style.alignSelf];
  }

  return css;
}

function renderCustomIcon(
  iconName: CustomIconName,
  sizePx: number,
  strokeWidth: number,
  color?: string
) {
  const safeColor = color ? sanitizeColorForCss(color) ?? "var(--accent)" : "var(--accent)";
  const props = {
    size: sizePx,
    strokeWidth,
    style: { color: safeColor },
    "aria-hidden": true as const,
  };

  switch (iconName) {
    case "sparkles":
      return <Sparkles {...props} />;
    case "rings":
      return <Gem {...props} />;
    case "calendar":
      return <Calendar {...props} />;
    case "map-pin":
      return <MapPin {...props} />;
    case "camera":
      return <Camera {...props} />;
    case "music":
      return <Music {...props} />;
    case "gift":
      return <Gift {...props} />;
    case "flower":
      return <Flower2 {...props} />;
    case "star":
      return <Star {...props} />;
    case "heart":
    default:
      return <Heart {...props} />;
  }
}

function renderCustomOrnament(
  kind: CustomOrnamentKind,
  widthPx: number,
  color?: string
) {
  const safeColor = color ? sanitizeColorForCss(color) ?? "var(--accent)" : "var(--accent)";
  const colorStyle: CSSProperties = { color: safeColor, width: `${widthPx}px` };

  switch (kind) {
    case "botanical":
      return (
        <svg
          viewBox="0 0 200 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={colorStyle}
          className="h-auto mx-auto"
          aria-hidden="true"
        >
          <path
            d="M12 22C42 22 65 22 100 22C135 22 158 22 188 22"
            stroke="currentColor"
            strokeWidth="0.9"
            opacity="0.7"
          />
          <path
            d="M100 22C94 14 86 11 78 13C82 20 90 23 100 22Z"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <path
            d="M100 22C106 14 114 11 122 13C118 20 110 23 100 22Z"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <path
            d="M100 22C95 30 88 33 82 31C86 24 92 22 100 22Z"
            stroke="currentColor"
            strokeWidth="0.8"
            opacity="0.8"
          />
          <path
            d="M100 22C105 30 112 33 118 31C114 24 108 22 100 22Z"
            stroke="currentColor"
            strokeWidth="0.8"
            opacity="0.8"
          />
          <circle cx="100" cy="22" r="2.2" fill="currentColor" />
        </svg>
      );
    case "crest":
      return (
        <svg
          viewBox="0 0 140 72"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={colorStyle}
          className="h-auto mx-auto"
          aria-hidden="true"
        >
          <path
            d="M70 8C86 8 98 20 98 36C98 52 86 64 70 64C54 64 42 52 42 36C42 20 54 8 70 8Z"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <path
            d="M70 14C82.5 14 92 23.8 92 36C92 48.2 82.5 58 70 58C57.5 58 48 48.2 48 36C48 23.8 57.5 14 70 14Z"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeDasharray="2 3"
          />
          <path d="M18 36H38M102 36H122" stroke="currentColor" strokeWidth="0.8" />
          <path
            d="M70 28L76 36L70 44L64 36Z"
            stroke="currentColor"
            strokeWidth="0.8"
          />
          <circle cx="70" cy="36" r="1.8" fill="currentColor" />
        </svg>
      );
    case "corners":
      return (
        <div
          className="relative mx-auto py-5 px-8 border border-[var(--border-subtle)]"
          style={colorStyle}
        >
          <CornerFrame className="opacity-85" />
          <div className="h-3" />
        </div>
      );
    case "diamond-line":
      return (
        <svg
          viewBox="0 0 220 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={colorStyle}
          className="h-auto mx-auto"
          aria-hidden="true"
        >
          <path d="M10 12H96M124 12H210" stroke="currentColor" strokeWidth="0.85" />
          <path
            d="M110 4L118 12L110 20L102 12Z"
            stroke="currentColor"
            strokeWidth="0.9"
          />
          <circle cx="110" cy="12" r="1.6" fill="currentColor" />
        </svg>
      );
    case "flourish":
    default:
      return (
        <div style={{ color: safeColor }}>
          <Flourish className="mx-auto" />
        </div>
      );
  }
}

export function CustomSection({
  sectionId,
  layoutMode,
  columns,
  gap,
  alignItems,
  elements,
  editorProps,
}: CustomSectionProps) {
  const isEditor = Boolean(editorProps?.isEditor);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState<string>("");

  const visibleElements = isEditor
    ? elements
    : elements.filter((el) => el.visible !== false);

  const selectedSet = new Set(editorProps?.selectedElementIds ?? []);
  if (editorProps?.selectedElementId) {
    selectedSet.add(editorProps.selectedElementId);
  }

  const handleElementSelect = (
    e: MouseEvent,
    elementId: string
  ) => {
    if (!isEditor) return;
    e.stopPropagation();
    editorProps?.onSelectElement?.(
      sectionId,
      elementId,
      e.metaKey || e.ctrlKey || e.shiftKey
    );
  };

  const handleElementContext = (
    e: MouseEvent,
    elementId: string
  ) => {
    if (!isEditor) return;
    e.preventDefault();
    e.stopPropagation();
    editorProps?.onElementContextMenu?.(e, sectionId, elementId);
  };

  const renderLeaf = (el: CustomLeafElement): React.ReactNode => {
    if (!isEditor && el.visible === false) return null;

    const isPrimarySelected = isEditor && editorProps?.selectedElementId === el.id;
    const isMultiSelected = isEditor && selectedSet.has(el.id);
    const commonStyle = buildCommonElementStyle(el.style);
    const labelText = el.label || KIND_LABEL_MAP[el.kind];
    const isEditing = isEditor && editingTextId === el.id && el.kind === "text";

    let inner: React.ReactNode = null;

    switch (el.kind) {
      case "text": {
        const roleClass =
          el.role === "heading"
            ? "font-display text-2xl sm:text-3xl font-normal text-[var(--text-primary)] leading-snug"
            : el.role === "subheading"
              ? "font-display text-lg sm:text-xl font-normal text-[var(--text-primary)] leading-snug"
              : el.role === "eyebrow"
                ? "eyebrow font-body text-[11px] uppercase tracking-[0.2em] text-[var(--accent)]"
                : "prose-editorial font-body text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed";

        if (isEditing) {
          inner = (
            <textarea
              autoFocus
              rows={Math.max(2, Math.min(8, draftText.split("\n").length))}
              value={draftText}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setDraftText(e.target.value)}
              onBlur={() => {
                setEditingTextId(null);
                if (draftText !== el.text) {
                  editorProps?.onUpdateTextElement?.(sectionId, el.id, draftText);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  setEditingTextId(null);
                } else if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  e.stopPropagation();
                  setEditingTextId(null);
                  if (draftText !== el.text) {
                    editorProps?.onUpdateTextElement?.(sectionId, el.id, draftText);
                  }
                }
              }}
              style={commonStyle}
              className={`${roleClass} w-full bg-[var(--bg-elevated)] border border-[var(--accent)] px-2.5 py-1.5 focus:outline-none resize-y`}
            />
          );
        } else {
          const Tag =
            el.role === "heading"
              ? "h2"
              : el.role === "subheading"
                ? "h3"
                : "p";
          inner = (
            <Tag
              style={commonStyle}
              onDoubleClick={
                isEditor && !el.locked
                  ? (e) => {
                      e.stopPropagation();
                      setDraftText(el.text);
                      setEditingTextId(el.id);
                    }
                  : undefined
              }
              title={
                isEditor && !el.locked
                  ? "Klik dua kali untuk mengedit teks langsung"
                  : undefined
              }
              className={`${roleClass} whitespace-pre-line`}
            >
              {el.text}
            </Tag>
          );
        }
        break;
      }

      case "image": {
        const media = buildMediaStyleCss(el.mediaStyle);
        const safeSrc = el.src.trim() && isSafeHttpOrRelativeUrl(el.src) ? el.src.trim() : "";
        const mergedContainerStyle: CSSProperties = {
          ...commonStyle,
          ...media.containerStyle,
        };
        inner = (
          <div
            style={mergedContainerStyle}
            className="overflow-hidden bg-[var(--bg-secondary)]"
          >
            {safeSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={safeSrc}
                alt={el.alt || "Foto"}
                referrerPolicy="no-referrer"
                style={media.imgStyle}
                className={`w-full block ${
                  media.hasAspectOverride ? "h-full object-cover" : "h-auto object-cover"
                }`}
              />
            ) : (
              <div className="w-full min-h-[140px] flex items-center justify-center border border-dashed border-[var(--border)] px-4 py-6 text-center font-body text-xs text-[var(--text-tertiary)]">
                Foto belum ditambahkan
              </div>
            )}
          </div>
        );
        break;
      }

      case "button": {
        const variantClass =
          el.variant === "solid"
            ? "bg-[var(--accent)] text-[var(--bg-primary)] border border-[var(--accent)] hover:opacity-90"
            : el.variant === "ghost"
              ? "bg-transparent text-[var(--accent)] border border-transparent hover:bg-[var(--bg-secondary)]"
              : "bg-transparent text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--accent)]";
        const safeHref = isSafeHttpOrRelativeUrl(el.href) ? el.href : "#";

        inner = (
          <a
            href={safeHref}
            target={el.openInNewTab ? "_blank" : undefined}
            rel={el.openInNewTab ? "noopener noreferrer" : undefined}
            onClick={
              isEditor
                ? (e) => {
                    e.preventDefault();
                  }
                : undefined
            }
            style={commonStyle}
            className={`inline-flex items-center justify-center px-5 py-2.5 font-body text-xs uppercase tracking-[0.16em] transition-colors ${variantClass}`}
          >
            {el.text}
          </a>
        );
        break;
      }

      case "divider": {
        const safeColor = el.color
          ? sanitizeColorForCss(el.color) ?? "var(--border)"
          : "var(--border)";
        const dividerStyle: CSSProperties = {
          width: `${el.widthPct}%`,
          height: el.dividerStyle === "gradient" ? `${el.thickness}px` : undefined,
          borderTopWidth: el.dividerStyle === "gradient" ? undefined : `${el.thickness}px`,
          borderTopStyle: el.dividerStyle === "gradient" ? undefined : el.dividerStyle,
          borderTopColor: el.dividerStyle === "gradient" ? undefined : safeColor,
          background:
            el.dividerStyle === "gradient"
              ? `linear-gradient(90deg, transparent 0%, ${safeColor} 50%, transparent 100%)`
              : undefined,
          marginInline: "auto",
          ...commonStyle,
        };
        inner = <div style={dividerStyle} aria-hidden="true" />;
        break;
      }

      case "shape": {
        const radiusMap: Record<typeof el.shape, string> = {
          rectangle: "0px",
          rounded: "14px",
          pill: "9999px",
          circle: "9999px",
          arch: "9999px 9999px 12px 12px",
        };
        const widthPx =
          el.shape === "circle" ? Math.min(el.widthPx, el.heightPx) : el.widthPx;
        const heightPx =
          el.shape === "circle" ? Math.min(el.widthPx, el.heightPx) : el.heightPx;
        const shapeStyle: CSSProperties = {
          width: `${widthPx}px`,
          height: `${heightPx}px`,
          borderRadius: radiusMap[el.shape],
          backgroundColor: "var(--bg-secondary)",
          border: "1px solid var(--border)",
          ...commonStyle,
        };
        inner = (
          <div
            style={shapeStyle}
            className="mx-auto flex items-center justify-center px-4 text-center"
          >
            {el.caption ? (
              <span className="font-body text-xs text-[var(--text-secondary)]">
                {el.caption}
              </span>
            ) : null}
          </div>
        );
        break;
      }

      case "icon": {
        inner = (
          <div
            style={commonStyle}
            className="inline-flex items-center justify-center p-1"
          >
            {renderCustomIcon(el.icon, el.sizePx, el.strokeWidth, el.color)}
          </div>
        );
        break;
      }

      case "ornament": {
        inner = (
          <div style={commonStyle} className="flex items-center justify-center">
            {renderCustomOrnament(el.ornament, el.widthPx, el.color)}
          </div>
        );
        break;
      }
    }

    if (!isEditor) {
      return (
        <div
          key={el.id}
          style={{
            width: el.style?.widthPct ? `${el.style.widthPct}%` : undefined,
            alignSelf: el.style?.alignSelf
              ? ALIGN_SELF_MAP[el.style.alignSelf]
              : undefined,
          }}
        >
          {inner}
        </div>
      );
    }

    return (
      <div
        key={el.id}
        data-custom-element-id={el.id}
        onClick={(e) => handleElementSelect(e, el.id)}
        onContextMenu={(e) => handleElementContext(e, el.id)}
        style={{
          width: el.style?.widthPct ? `${el.style.widthPct}%` : undefined,
          alignSelf: el.style?.alignSelf
            ? ALIGN_SELF_MAP[el.style.alignSelf]
            : undefined,
        }}
        className={`group/el relative transition-shadow ${
          isPrimarySelected
            ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-primary)] z-[3]"
            : isMultiSelected
              ? "ring-1 ring-dashed ring-[var(--accent)] z-[2]"
              : "hover:ring-1 hover:ring-[var(--accent)]/60"
        } ${el.visible === false ? "opacity-40 outline-1 outline-dashed outline-amber-500" : ""}`}
      >
        <span
          className={`pointer-events-none absolute -top-4 left-0 z-20 inline-flex items-center gap-1 px-1.5 py-0.5 font-body text-[9px] uppercase tracking-[0.1em] transition-opacity ${
            isPrimarySelected || isMultiSelected
              ? "opacity-100 bg-[var(--accent)] text-[var(--bg-primary)]"
              : "opacity-0 group-hover/el:opacity-100 bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border)]"
          }`}
        >
          {el.locked ? <Lock size={8} aria-hidden="true" /> : null}
          {labelText}
        </span>
        {inner}
      </div>
    );
  };

  const renderNode = (node: CustomElementNode): React.ReactNode => {
    if (node.kind !== "group") {
      return renderLeaf(node);
    }

    if (!isEditor && node.visible === false) return null;

    const visibleChildren = isEditor
      ? node.children
      : node.children.filter((c) => c.visible !== false);

    const commonStyle = buildCommonElementStyle(node.style);
    const groupLayoutClass = `flex ${
      node.direction === "row" ? "flex-row" : "flex-col"
    } ${node.wrap ? "flex-wrap" : "flex-nowrap"} ${
      ALIGN_CLASS_MAP[node.alignItems]
    } ${JUSTIFY_CLASS_MAP[node.justifyContent]}`;

    const isPrimarySelected = isEditor && editorProps?.selectedElementId === node.id;
    const isMultiSelected = isEditor && selectedSet.has(node.id);

    if (!isEditor) {
      return (
        <div
          key={node.id}
          style={{
            gap: `${node.gap}px`,
            ...commonStyle,
          }}
          className={groupLayoutClass}
        >
          {visibleChildren.map((child) => renderLeaf(child))}
        </div>
      );
    }

    return (
      <div
        key={node.id}
        data-custom-element-id={node.id}
        onClick={(e) => handleElementSelect(e, node.id)}
        onContextMenu={(e) => handleElementContext(e, node.id)}
        style={{
          gap: `${node.gap}px`,
          ...commonStyle,
        }}
        className={`group/el relative p-2 transition-shadow ${groupLayoutClass} ${
          isPrimarySelected
            ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-primary)] z-[3]"
            : isMultiSelected
              ? "ring-1 ring-dashed ring-[var(--accent)] z-[2]"
              : "border border-dashed border-[var(--border)]/80 hover:border-[var(--accent)]"
        } ${node.visible === false ? "opacity-40" : ""}`}
      >
        <span
          className={`pointer-events-none absolute -top-4 left-0 z-20 inline-flex items-center gap-1 px-1.5 py-0.5 font-body text-[9px] uppercase tracking-[0.1em] transition-opacity ${
            isPrimarySelected || isMultiSelected
              ? "opacity-100 bg-[var(--accent)] text-[var(--bg-primary)]"
              : "opacity-0 group-hover/el:opacity-100 bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border)]"
          }`}
        >
          {node.locked ? <Lock size={8} aria-hidden="true" /> : null}
          {node.label || `Grup (${node.children.length})`}
        </span>
        {visibleChildren.length === 0 ? (
          <div className="px-4 py-3 font-body text-[11px] text-[var(--text-tertiary)] italic">
            Grup kosong — tambahkan elemen di panel kanan
          </div>
        ) : (
          visibleChildren.map((child) => renderLeaf(child))
        )}
      </div>
    );
  };

  const containerStyle: CSSProperties = {
    gap: `${gap}px`,
    ...(layoutMode === "grid"
      ? {
          gridTemplateColumns: `repeat(${Math.max(1, Math.min(4, columns))}, minmax(0, 1fr))`,
        }
      : {}),
  };

  const layoutClass =
    layoutMode === "grid"
      ? `grid ${ALIGN_CLASS_MAP[alignItems]}`
      : layoutMode === "row"
        ? `flex flex-row flex-wrap justify-center ${ALIGN_CLASS_MAP[alignItems]}`
        : `flex flex-col ${ALIGN_CLASS_MAP[alignItems]}`;

  return (
    <section
      id={`section-${sectionId}`}
      className="py-12 md:py-16 px-6 md:px-10"
    >
      <div className="max-w-4xl mx-auto">
        {visibleElements.length === 0 ? (
          isEditor ? (
            <div className="border border-dashed border-[var(--border)] bg-[var(--bg-secondary)]/40 px-6 py-10 text-center space-y-2">
              <p className="font-body text-xs uppercase tracking-[0.16em] text-[var(--accent)]">
                Bagian Kustom
              </p>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                Tambahkan teks, foto, tombol, ikon, garis pembatas, atau ornamen dari panel kanan untuk menyusun bagian bebas.
              </p>
            </div>
          ) : null
        ) : (
          <div style={containerStyle} className={layoutClass}>
            {visibleElements.map((el) => renderNode(el))}
          </div>
        )}
      </div>
    </section>
  );
}

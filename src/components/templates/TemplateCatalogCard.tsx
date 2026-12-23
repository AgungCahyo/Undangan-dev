"use client";

import { memo, type ReactNode } from "react";
import { themes } from "@/src/data/theme";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import {
  TEMPLATE_CATEGORY_LABELS,
  type StarterTemplateKey,
  type TemplateCategory,
  type TemplateTier,
} from "@/src/modules/invitations/templates-catalog";

export interface PublicTemplateSummary {
  key: StarterTemplateKey;
  slug: string;
  label: string;
  tagline: string;
  description: string;
  category: TemplateCategory;
  tier: TemplateTier;
  theme: keyof typeof themes;
  previewImage: string;
  highlights: readonly string[];
  displayPair: string;
  displayDate: string;
  fontPairing?: string;
  designVersion?: string;
}

interface TemplateCatalogCardProps {
  item: PublicTemplateSummary;
  priority?: boolean;
  selected?: boolean;
  selectedBadgeLabel?: string;
  showPairOverlay?: boolean;
  showTierBadge?: boolean;
  tierHint?: string;
  onPreview?: (item: PublicTemplateSummary) => void;
  actions: ReactNode;
}

/**
 * Single shared editorial template card used by both public `/templates` and
 * authenticated `/dashboard` template discovery. Renders real preview images
 * sourced directly from TEMPLATE_CATALOG with consistent 4:3 framing.
 */
export const TemplateCatalogCard = memo(function TemplateCatalogCard({
  item,
  priority = false,
  selected = false,
  selectedBadgeLabel = "Dipilih",
  showPairOverlay = true,
  showTierBadge = true,
  tierHint,
  onPreview,
  actions,
}: TemplateCatalogCardProps) {
  const palette = themes[item.theme];
  const imgSrc = resolvePreviewImageUrl(item.previewImage, 640);
  const categoryLabel = TEMPLATE_CATEGORY_LABELS[item.category] ?? item.category;

  const thumbnailContent = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imgSrc}
        alt={`Pratinjau template ${item.label}`}
        width={640}
        height={480}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        referrerPolicy="no-referrer"
        className={`h-full w-full object-cover object-[50%_22%] ${
          onPreview ? "transition-transform duration-300 group-hover:scale-[1.03]" : ""
        }`}
      />
      {showPairOverlay ? (
        <div
          className="absolute inset-0 flex flex-col justify-end p-5 text-white pointer-events-none"
          style={{
            background: `linear-gradient(to top, ${palette.overlay}d9 0%, ${palette.overlay}40 45%, transparent 75%)`,
          }}
        >
          <p className="font-display text-2xl italic leading-tight">{item.displayPair}</p>
        </div>
      ) : null}
      {selected ? (
        <span className="absolute top-3 right-3 bg-[var(--text-primary)] text-[var(--bg-primary)] px-2.5 py-1 font-body text-[11px] font-medium">
          {selectedBadgeLabel}
        </span>
      ) : null}
    </>
  );

  return (
    <article
      className={`border bg-[var(--bg-elevated)] flex flex-col justify-between transition-colors ${
        selected
          ? "border-[var(--text-primary)] ring-1 ring-[var(--text-primary)]/20"
          : "border-[var(--border)] hover:border-[var(--accent)]"
      }`}
    >
      <div>
        {onPreview ? (
          <button
            type="button"
            onClick={() => onPreview(item)}
            aria-label={`Lihat pratinjau template ${item.label}`}
            className="group block w-full text-left relative aspect-[4/3] overflow-hidden border-b border-[var(--border-subtle)] cursor-pointer"
            style={{ backgroundColor: palette.bgSecondary }}
          >
            {thumbnailContent}
          </button>
        ) : (
          <div
            className="relative aspect-[4/3] overflow-hidden border-b border-[var(--border-subtle)]"
            style={{ backgroundColor: palette.bgSecondary }}
          >
            {thumbnailContent}
          </div>
        )}

        <div className="p-5 space-y-2">
          <div className="flex items-center justify-between gap-2 font-body text-xs text-[var(--text-tertiary)]">
            <span>
              {showTierBadge ? (
                <>
                  <span
                    className={
                      item.tier === "premium"
                        ? "text-[var(--accent)] font-medium"
                        : "text-[var(--text-secondary)] font-medium"
                    }
                  >
                    {item.tier === "premium" ? "Premium" : "Gratis"}
                  </span>
                  <span aria-hidden="true"> · </span>
                </>
              ) : null}
              <span>{categoryLabel}</span>
              <span aria-hidden="true"> · </span>
              <span>{palette.label}</span>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
              <span
                className="h-2.5 w-2.5 border border-[var(--border)]"
                style={{ backgroundColor: palette.bgPrimary }}
              />
              <span
                className="h-2.5 w-2.5 border border-[var(--border)]"
                style={{ backgroundColor: palette.accent }}
              />
            </span>
          </div>
          <h2 className="font-display text-2xl text-[var(--text-primary)] leading-snug">
            {item.label}
          </h2>
          <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-2">
            {item.description}
          </p>
          {tierHint ? (
            <p className="font-body text-[11px] text-[var(--text-tertiary)]">{tierHint}</p>
          ) : item.fontPairing ? (
            <p className="font-body text-xs text-[var(--text-tertiary)]">{item.fontPairing}</p>
          ) : null}
        </div>
      </div>

      <div className="px-5 py-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
        {actions}
      </div>
    </article>
  );
});

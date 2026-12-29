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
 * Shared borderless gallery specimen plate used by both public `/templates`
 * and authenticated `/dashboard`. Lets the invitation artwork lead while
 * keeping metadata quiet and unboxed.
 */
export const TemplateCatalogCard = memo(function TemplateCatalogCard({
  item,
  priority = false,
  selected = false,
  selectedBadgeLabel = "Dipilih",
  showPairOverlay = false,
  showTierBadge = false,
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
        alt={`Sampul desain ${item.label}`}
        width={640}
        height={480}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        referrerPolicy="no-referrer"
        className={`h-full w-full object-cover object-center transition-transform duration-500 ${
          onPreview ? "group-hover:scale-[1.03]" : "hover:scale-[1.02]"
        }`}
      />
      {showPairOverlay ? (
        <div
          className="absolute inset-0 flex flex-col justify-end p-5 text-white pointer-events-none"
          style={{
            background: `linear-gradient(to top, ${palette.overlay}d9 0%, ${palette.overlay}40 45%, transparent 75%)`,
          }}
        >
          <p className="font-editorial-specimen text-2xl italic leading-tight">{item.displayPair}</p>
        </div>
      ) : null}
      {selected ? (
        <span className="absolute top-3 right-3 rounded-lg bg-[var(--ws-primary)] text-white px-2.5 py-1 text-xs font-medium shadow-sm">
          {selectedBadgeLabel}
        </span>
      ) : null}
    </>
  );

  return (
    <article className="ws-card overflow-hidden flex flex-col justify-between group transition-shadow duration-200 hover:shadow-[0_4px_24px_rgba(36,30,26,0.08)]">
      <div>
        {onPreview ? (
          <button
            type="button"
            onClick={() => onPreview(item)}
            aria-label={`Lihat pratinjau desain ${item.label}`}
            className={`block w-full text-left relative aspect-[4/3] overflow-hidden cursor-pointer ${
              selected ? "ring-2 ring-inset ring-[var(--ws-primary)]" : ""
            }`}
            style={{ backgroundColor: palette.bgSecondary }}
          >
            {thumbnailContent}
          </button>
        ) : (
          <div
            className={`relative aspect-[4/3] overflow-hidden ${
              selected ? "ring-2 ring-inset ring-[var(--ws-primary)]" : ""
            }`}
            style={{ backgroundColor: palette.bgSecondary }}
          >
            {thumbnailContent}
          </div>
        )}

        <div className="p-3.5 sm:p-5 pb-2.5 sm:pb-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ws-text-muted)]">
            <span className="truncate">
              {showTierBadge ? (
                <>
                  <span
                    className={
                      item.tier === "premium"
                        ? "text-[var(--ws-accent)] font-medium"
                        : "text-[var(--ws-text-secondary)] font-medium"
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
                className="h-2.5 w-2.5 rounded-full border border-[var(--ws-border)]"
                style={{ backgroundColor: palette.bgPrimary }}
              />
              <span
                className="h-2.5 w-2.5 rounded-full border border-[var(--ws-border)]"
                style={{ backgroundColor: palette.accent }}
              />
            </span>
          </div>

          <h2 className="text-lg font-semibold tracking-[-0.015em] text-[var(--ws-text)] leading-snug">
            {item.label}
          </h2>

          <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed line-clamp-2">
            {item.description}
          </p>

          {tierHint ? (
            <p className="text-xs text-[var(--ws-text-muted)]">{tierHint}</p>
          ) : item.fontPairing ? (
            <p className="text-xs text-[var(--ws-text-muted)]">{item.fontPairing}</p>
          ) : null}
        </div>
      </div>

      <div className="px-3.5 sm:px-5 py-2.5 sm:py-3.5 border-t border-[var(--ws-border-subtle)] flex flex-wrap items-center justify-between gap-3">
        {actions}
      </div>
    </article>
  );
});

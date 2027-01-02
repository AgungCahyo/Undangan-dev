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
 * Framed art-print stationery card shared across public `/templates`
 * and authenticated `/dashboard`. Lets each invitation cover stand out
 * like a tactile print proof with palette ink dots and crisp action rail.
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
          onPreview ? "group-hover:scale-[1.04]" : "group-hover:scale-[1.03]"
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
        <span className="absolute top-3 right-3 rounded-full bg-[var(--ed-primary,var(--ws-primary))] text-white px-3 py-1 text-xs font-semibold tracking-[0.02em]">
          {selectedBadgeLabel}
        </span>
      ) : null}
    </>
  );

  return (
    <article className="flex flex-col justify-between group rounded-[16px] bg-[#fffdf9] border border-[var(--ed-rule,var(--ws-border))] p-3.5 sm:p-4 transition-transform duration-200 hover:-translate-y-1 shadow-[0_2px_6px_rgba(30,21,18,0.04),0_14px_30px_-20px_rgba(30,21,18,0.22)]">
      <div className="space-y-3.5">
        {onPreview ? (
          <button
            type="button"
            onClick={() => onPreview(item)}
            aria-label={`Lihat pratinjau desain ${item.label}`}
            className={`block w-full text-left relative aspect-[4/3] overflow-hidden rounded-[10px] cursor-pointer ${
              selected ? "ring-2 ring-offset-2 ring-[var(--ed-primary,var(--ws-primary))]" : ""
            }`}
            style={{ backgroundColor: palette.bgSecondary }}
          >
            {thumbnailContent}
          </button>
        ) : (
          <div
            className={`relative aspect-[4/3] overflow-hidden rounded-[10px] ${
              selected ? "ring-2 ring-offset-2 ring-[var(--ed-primary,var(--ws-primary))]" : ""
            }`}
            style={{ backgroundColor: palette.bgSecondary }}
          >
            {thumbnailContent}
          </div>
        )}

        <div className="px-0.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ed-ink-muted,var(--ws-text-muted))]">
            <span className="truncate">
              {showTierBadge ? (
                <>
                  <span
                    className={
                      item.tier === "premium"
                        ? "text-[var(--ed-accent,var(--ws-accent))] font-semibold"
                        : "text-[var(--ed-ink-soft,var(--ws-text-secondary))] font-semibold"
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
                className="h-3 w-3 rounded-full border border-[var(--ed-rule-strong,var(--ws-border))]"
                style={{ backgroundColor: palette.bgPrimary }}
              />
              <span
                className="h-3 w-3 rounded-full border border-[var(--ed-rule-strong,var(--ws-border))]"
                style={{ backgroundColor: palette.accent }}
              />
            </span>
          </div>

          <h2 className="font-display text-[24px] font-medium tracking-[-0.02em] text-[var(--ed-ink,var(--ws-text))] leading-snug">
            {item.label}
          </h2>

          <p className="text-sm text-[var(--ed-ink-soft,var(--ws-text-secondary))] leading-relaxed line-clamp-2">
            {item.description}
          </p>

          {tierHint ? (
            <p className="text-xs text-[var(--ed-ink-muted,var(--ws-text-muted))]">{tierHint}</p>
          ) : item.fontPairing ? (
            <p className="text-xs text-[var(--ed-ink-muted,var(--ws-text-muted))]">
              {item.fontPairing}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-4 pt-2.5 border-t border-[var(--ed-rule,var(--ws-border-subtle))] px-0.5 flex flex-wrap items-center justify-between gap-3">
        {actions}
      </div>
    </article>
  );
});

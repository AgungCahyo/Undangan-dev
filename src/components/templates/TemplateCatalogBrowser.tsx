"use client";

import { useDeferredValue, useId, useMemo, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Search, X } from "lucide-react";
import { themes } from "@/src/data/theme";
import {
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REDUCED_TRANSITION,
} from "@/src/lib/motion";
import type {
  TemplateCategory,
  TemplateTier,
} from "@/src/modules/invitations/templates-catalog";
import { EmptyState } from "@/src/components/ui/primitives";
import {
  TemplateCatalogCard,
  type PublicTemplateSummary,
} from "./TemplateCatalogCard";

const CATEGORIES: ReadonlyArray<{ key: "all" | TemplateCategory; label: string }> = [
  { key: "all", label: "Semua Koleksi" },
  { key: "editorial", label: "Editorial" },
  { key: "botanical", label: "Botanical" },
  { key: "minimal", label: "Minimalis" },
  { key: "classic", label: "Klasik" },
];

const TIER_FILTERS: ReadonlyArray<{ key: "all" | TemplateTier; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "free", label: "Gratis" },
  { key: "premium", label: "Premium" },
];

interface TemplateCatalogBrowserProps {
  items: readonly PublicTemplateSummary[];
  selectedKey?: string | null;
  showPairOverlay?: boolean;
  showTierControls?: boolean;
  renderActions: (item: PublicTemplateSummary) => ReactNode;
  getTierHint?: (item: PublicTemplateSummary) => string | undefined;
  onPreview?: (item: PublicTemplateSummary) => void;
}

/**
 * Shared curated catalog browser with editorial underline filter rail
 * reused across public `/templates` and authenticated `/dashboard`.
 */
export function TemplateCatalogBrowser({
  items,
  selectedKey,
  showPairOverlay = false,
  showTierControls = false,
  renderActions,
  getTierHint,
  onPreview,
}: TemplateCatalogBrowserProps) {
  const [category, setCategory] = useState<"all" | TemplateCategory>("all");
  const [tierFilter, setTierFilter] = useState<"all" | TemplateTier>("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const prefersReduced = useReducedMotion();
  const scopeId = useId();

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (showTierControls && tierFilter !== "all" && item.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.tagline.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.highlights.some((h) => h.toLowerCase().includes(q)) ||
        themes[item.theme].label.toLowerCase().includes(q) ||
        (item.tier === "free" ? "gratis free" : "premium").includes(q)
      );
    });
  }, [items, category, tierFilter, deferredQuery, showTierControls]);

  const hasActiveFilter =
    category !== "all" || (showTierControls && tierFilter !== "all") || query.trim().length > 0;

  return (
    <div className="space-y-8">
      <section
        aria-label="Filter dan pencarian desain"
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--ed-rule,var(--ws-border-subtle))] pb-3 lg:pb-0"
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 min-w-0">
          <div className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar max-w-full">
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setCategory(cat.key)}
                  className={`relative whitespace-nowrap shrink-0 min-h-[44px] pb-3 pt-2 text-sm transition-colors ${
                    isSelected
                      ? "text-[var(--ed-ink,var(--ws-text))] font-semibold"
                      : "text-[var(--ed-ink-muted,var(--ws-text-secondary))] hover:text-[var(--ed-ink,var(--ws-text))] font-normal"
                  }`}
                >
                  {cat.label}
                  {isSelected ? (
                    <motion.span
                      layoutId={`${scopeId}-cat-underline`}
                      aria-hidden="true"
                      transition={
                        prefersReduced
                          ? MOTION_REDUCED_TRANSITION
                          : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.emphasis }
                      }
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[var(--ed-primary,var(--ws-primary))]"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {showTierControls ? (
            <div
              role="group"
              aria-label="Filter jenis desain"
              className="inline-flex items-center gap-3 shrink-0 pb-2 lg:pb-3 lg:pl-4 lg:border-l border-[var(--ws-border-subtle)]"
            >
              {TIER_FILTERS.map((tf) => {
                const isSelected = tierFilter === tf.key;
                return (
                  <button
                    key={tf.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setTierFilter(tf.key)}
                    className={`whitespace-nowrap shrink-0 min-h-[44px] sm:min-h-[34px] text-xs transition-colors ${
                      isSelected
                        ? "text-[var(--ws-primary)] font-semibold underline underline-offset-4"
                        : "text-[var(--ws-text-muted)] hover:text-[var(--ws-text)]"
                    }`}
                  >
                    {tf.label}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto shrink-0 lg:pb-2.5">
          <div className="relative flex-1 lg:w-64">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ed-ink-muted,var(--ws-text-muted))]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari gaya atau warna..."
              aria-label="Cari desain"
              className="w-full min-h-[44px] sm:min-h-[40px] rounded-[6px] border border-[var(--ed-rule-strong,var(--ws-border))] bg-white/85 pl-9 pr-11 !text-base sm:!text-sm text-[var(--ed-ink,var(--ws-text))] placeholder:text-[var(--ed-ink-muted,var(--ws-text-muted))] focus:outline-none focus:border-[var(--ed-primary,var(--ws-primary))] focus:ring-2 focus:ring-[var(--ed-primary,var(--ws-primary))]/10"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--ed-ink-muted,var(--ws-text-muted))] hover:text-[var(--ed-ink,var(--ws-text))]"
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <span className="text-xs text-[var(--ed-ink-muted,var(--ws-text-muted))] tabular-nums whitespace-nowrap shrink-0">
            {filtered.length} desain
          </span>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          eyebrow="Tidak ditemukan"
          title="Tidak ada desain yang cocok"
          description="Coba ubah kata kunci atau pilih kategori lain."
          action={
            hasActiveFilter ? (
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setTierFilter("all");
                  setQuery("");
                }}
                className="ws-btn-secondary"
              >
                Reset filter
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, idx) => (
            <TemplateCatalogCard
              key={item.slug}
              item={item}
              priority={idx < 3}
              selected={selectedKey === item.key}
              showPairOverlay={showPairOverlay}
              showTierBadge={showTierControls}
              tierHint={getTierHint?.(item)}
              onPreview={onPreview}
              actions={renderActions(item)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

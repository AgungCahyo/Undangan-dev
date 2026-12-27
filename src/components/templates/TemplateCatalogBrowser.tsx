"use client";

import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { themes } from "@/src/data/theme";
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
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--border)] pb-0"
      >
        <div className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => {
            const isSelected = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setCategory(cat.key)}
                className={`whitespace-nowrap shrink-0 pb-3.5 min-h-[44px] inline-flex items-end font-body text-sm border-b-2 transition-colors ${
                  isSelected
                    ? "border-[var(--text-primary)] text-[var(--text-primary)] font-medium"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}

          {showTierControls ? (
            <div
              role="group"
              aria-label="Filter jenis desain"
              className="inline-flex items-center gap-3 pl-4 ml-1 border-l border-[var(--border)] shrink-0 pb-3.5"
            >
              {TIER_FILTERS.map((tf) => {
                const isSelected = tierFilter === tf.key;
                return (
                  <button
                    key={tf.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setTierFilter(tf.key)}
                    className={`whitespace-nowrap shrink-0 font-body text-xs transition-colors ${
                      isSelected
                        ? "text-[var(--accent)] font-medium underline underline-offset-4"
                        : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {tf.label}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto pb-3">
          <div className="relative flex-1 lg:w-64">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari gaya atau warna..."
              aria-label="Cari desain"
              className="input-box pl-9 pr-8 min-h-[42px]"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <span className="font-body text-xs text-[var(--text-tertiary)] tabular-nums whitespace-nowrap shrink-0">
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
                className="btn-editorial-sm min-h-[44px]"
              >
                Reset Filter
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-x-7 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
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

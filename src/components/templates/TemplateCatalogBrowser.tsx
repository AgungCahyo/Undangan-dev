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
    <div className="space-y-6">
      <section
        aria-label="Filter dan pencarian desain"
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="inline-flex items-center gap-1 rounded-[12px] bg-[var(--ws-soft)] p-1 overflow-x-auto no-scrollbar max-w-full">
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setCategory(cat.key)}
                  className={`whitespace-nowrap shrink-0 px-3.5 min-h-[44px] sm:min-h-[36px] rounded-[9px] text-sm sm:text-[13px] transition-colors ${
                    isSelected
                      ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                      : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] font-medium"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {showTierControls ? (
            <div
              role="group"
              aria-label="Filter jenis desain"
              className="inline-flex items-center gap-1 rounded-[12px] bg-[var(--ws-soft)] p-1 shrink-0"
            >
              {TIER_FILTERS.map((tf) => {
                const isSelected = tierFilter === tf.key;
                return (
                  <button
                    key={tf.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setTierFilter(tf.key)}
                    className={`whitespace-nowrap shrink-0 px-3 min-h-[44px] sm:min-h-[36px] rounded-[9px] text-xs transition-colors ${
                      isSelected
                        ? "bg-[var(--ws-surface)] text-[var(--ws-text)] font-semibold shadow-[var(--ws-shadow-sm)]"
                        : "text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] font-medium"
                    }`}
                  >
                    {tf.label}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto shrink-0">
          <div className="relative flex-1 lg:w-64">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ws-text-muted)]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari gaya atau warna..."
              aria-label="Cari desain"
              className="w-full min-h-[44px] sm:min-h-[42px] rounded-[11px] border border-[var(--ws-border)] bg-[var(--ws-surface)] pl-9 pr-11 !text-base sm:!text-sm text-[var(--ws-text)] placeholder:text-[var(--ws-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--ws-accent)]/25"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-0 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center text-[var(--ws-text-muted)] hover:text-[var(--ws-text)]"
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <span className="text-xs text-[var(--ws-text-muted)] tabular-nums whitespace-nowrap shrink-0">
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
        <div className="grid gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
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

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
 * Shared filterable/searchable template catalog grid reused identically by
 * public `/templates` and authenticated `/dashboard`.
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
        aria-label="Filter dan pencarian template"
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const isSelected = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setCategory(cat.key)}
                className={`whitespace-nowrap shrink-0 px-3 py-1.5 min-h-[38px] font-body text-xs font-medium border transition-colors ${
                  isSelected
                    ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border)] hover:text-[var(--text-primary)]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}

          {showTierControls ? (
            <>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block h-5 w-px bg-[var(--border)] mx-1"
              />

              <div
                role="group"
                aria-label="Filter tingkat template"
                className="inline-flex border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              >
                {TIER_FILTERS.map((tf, idx) => {
                  const isSelected = tierFilter === tf.key;
                  return (
                    <button
                      key={tf.key}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setTierFilter(tf.key)}
                      className={`whitespace-nowrap shrink-0 px-3 py-1.5 min-h-[38px] font-body text-xs transition-colors ${
                        idx > 0 ? "border-l border-[var(--border-subtle)]" : ""
                      } ${
                        isSelected
                          ? "bg-[var(--accent)] text-white font-medium"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {tf.label}
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto">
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
              placeholder="Cari gaya, warna, atau fitur..."
              aria-label="Cari template"
              className="input-box pl-9 pr-8"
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
          title="Tidak ada template yang cocok"
          description="Coba ubah kata kunci pencarian atau tampilkan semua kategori template untuk melihat pilihan lain."
          action={
            hasActiveFilter ? (
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setTierFilter("all");
                  setQuery("");
                }}
                className="btn-editorial-sm"
              >
                Reset Filter
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-6 sm:gap-7 md:grid-cols-2 lg:grid-cols-3">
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

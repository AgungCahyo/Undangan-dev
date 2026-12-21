"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, Search, X } from "lucide-react";
import { themes } from "@/src/data/theme";
import type {
  TemplateCategory,
  TemplateTier,
  StarterTemplateKey,
} from "@/src/modules/invitations/templates-catalog";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { EmptyState } from "@/src/components/ui/primitives";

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

const CATEGORIES: Array<{ key: "all" | TemplateCategory; label: string }> = [
  { key: "all", label: "Semua Koleksi" },
  { key: "editorial", label: "Editorial" },
  { key: "botanical", label: "Botanical" },
  { key: "minimal", label: "Minimalis" },
  { key: "classic", label: "Klasik" },
];

const TIER_FILTERS: Array<{ key: "all" | TemplateTier; label: string }> = [
  { key: "all", label: "Semua Tingkat" },
  { key: "free", label: "Gratis" },
  { key: "premium", label: "Premium" },
];

export function TemplatesGalleryClient({
  items,
}: {
  items: readonly PublicTemplateSummary[];
}) {
  const [category, setCategory] = useState<"all" | TemplateCategory>("all");
  const [tierFilter, setTierFilter] = useState<"all" | TemplateTier>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (tierFilter !== "all" && item.tier !== tierFilter) return false;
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
  }, [items, category, tierFilter, query]);

  const hasActiveFilter = category !== "all" || tierFilter !== "all" || query.trim().length > 0;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <PublicHeader active="templates" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 md:py-12 space-y-8">
        <section className="max-w-2xl space-y-3">
          <p className="eyebrow text-[var(--accent)]">Siap Pakai & Dapat Disesuaikan</p>
          <h1 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
            Koleksi Template Undangan
          </h1>
          <p className="font-body text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Pilih desain yang sesuai dengan suasana acara Anda. Pilihan template tetap tersimpan
            saat Anda masuk atau mendaftar, dan seluruh warna, foto, serta urutan bagian dapat
            diubah di Visual Studio.
          </p>
        </section>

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
                  className={`whitespace-nowrap shrink-0 px-3 py-1.5 min-h-[36px] font-body text-xs font-medium border transition-colors ${
                    isSelected
                      ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}

            <span aria-hidden="true" className="hidden sm:inline-block h-5 w-px bg-[var(--border)] mx-1" />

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
                    className={`whitespace-nowrap shrink-0 px-3 py-1.5 min-h-[36px] font-body text-xs transition-colors ${
                      idx > 0 ? "border-l border-[var(--border-subtle)]" : ""
                    } ${
                      isSelected
                        ? "bg-[var(--accent)] text-white font-medium"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {tf.key === "all" ? "Semua" : tf.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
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
          <div className="grid gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              const palette = themes[item.theme];
              return (
                <article
                  key={item.slug}
                  className="border border-[var(--border)] bg-[var(--bg-elevated)] flex flex-col justify-between transition-colors hover:border-[var(--accent)]"
                >
                  <div>
                    <div
                      className="relative aspect-[4/3] overflow-hidden border-b border-[var(--border-subtle)]"
                      style={{ backgroundColor: palette.bgSecondary }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewImage}
                        alt={`Pratinjau template ${item.label}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <div
                        className="absolute inset-0 flex flex-col justify-end p-5 text-white pointer-events-none"
                        style={{
                          background: `linear-gradient(to top, ${palette.overlay}d9 0%, ${palette.overlay}40 45%, transparent 75%)`,
                        }}
                      >
                        <p className="font-display text-2xl italic leading-tight">
                          {item.displayPair}
                        </p>
                      </div>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <p className="font-body text-xs text-[var(--text-tertiary)]">
                        <span className={item.tier === "premium" ? "text-[var(--accent)] font-medium" : ""}>
                          {item.tier === "premium" ? "Premium" : "Gratis"}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="capitalize">{item.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{palette.label}</span>
                      </p>
                      <h2 className="font-display text-2xl text-[var(--text-primary)]">
                        {item.label}
                      </h2>
                      <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                        {item.description}
                      </p>
                      {item.fontPairing ? (
                        <p className="font-body text-xs text-[var(--text-tertiary)]">
                          {item.fontPairing}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="px-5 py-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <Link
                      href={`/templates/${item.slug}`}
                      className="btn-editorial-sm min-h-[40px]"
                    >
                      <Eye size={13} aria-hidden="true" />
                      Pratinjau
                    </Link>
                    <Link
                      href={`/dashboard?template=${encodeURIComponent(item.slug)}`}
                      className="btn-editorial-filled inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-2.5 !px-4 min-h-[40px]"
                    >
                      Gunakan Template
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}

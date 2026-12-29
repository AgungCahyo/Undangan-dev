"use client";

import { useCallback } from "react";
import Link from "next/link";
import { ArrowRight, Eye } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { themes } from "@/src/data/theme";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { TEMPLATE_CATEGORY_LABELS } from "@/src/modules/invitations/templates-catalog";
import { TemplateCatalogBrowser } from "./TemplateCatalogBrowser";
import type { PublicTemplateSummary } from "./TemplateCatalogCard";

export type { PublicTemplateSummary };

export function TemplatesGalleryClient({
  items,
}: {
  items: readonly PublicTemplateSummary[];
}) {
  const featured = items.find((i) => i.slug === "editorial-gold") ?? items[0] ?? null;
  const featuredPalette = featured ? themes[featured.theme] : null;

  const renderActions = useCallback(
    (item: PublicTemplateSummary) => (
      <>
        <Link
          href={`/templates/${item.slug}`}
          className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] text-sm font-medium text-[var(--ws-text)] hover:text-[var(--accent-text)] whitespace-nowrap transition-colors"
        >
          <Eye size={14} aria-hidden="true" />
          Lihat contoh
        </Link>
        <Link
          href={`/dashboard?template=${encodeURIComponent(item.slug)}`}
          className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] text-sm font-semibold text-[var(--accent-text)] hover:text-[var(--ws-text)] whitespace-nowrap transition-colors"
        >
          Pilih desain
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </>
    ),
    []
  );

  return (
    <div className="kn-workspace min-h-screen bg-[var(--ws-canvas)] text-[var(--ws-text)] flex flex-col">
      <PublicHeader active="templates" />

      <main className="flex-1">
        {/* Collection Masthead */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-7 md:pt-12 md:pb-12 space-y-6 md:space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-5 pb-5 border-b border-[var(--ws-border-subtle)]">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-[var(--accent-text)]">
                Katalog Desain KalaNikah
              </p>
              <h1 className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] leading-[1.12] text-[var(--ws-text)]">
                Koleksi desain yang dirancang untuk dikenang.
              </h1>
            </div>
            <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed max-w-sm">
              Coba seluruh desain secara gratis. Desain template, foto, lagu, dan teks tetap bisa
              diganti kapan saja tanpa kehilangan data.
            </p>
          </div>

          {/* Spotlight Card */}
          {featured && featuredPalette ? (
            <div className="ws-card grid gap-5 lg:gap-7 lg:grid-cols-12 items-center p-4 sm:p-7">
              <Link
                href={`/templates/${featured.slug}`}
                className="lg:col-span-7 block group overflow-hidden rounded-xl aspect-[4/3] bg-[var(--ws-soft)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvePreviewImageUrl(featured.previewImage, 828)}
                  alt={`Edisi unggulan ${featured.label}`}
                  width={828}
                  height={621}
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </Link>

              <div className="lg:col-span-5 space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--ws-text-muted)]">
                  <span>
                    Sorotan · {TEMPLATE_CATEGORY_LABELS[featured.category]} · {featuredPalette.label}
                  </span>
                  <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                    <span
                      className="h-3 w-3 rounded-full border border-[var(--ws-border)]"
                      style={{ backgroundColor: featuredPalette.bgPrimary }}
                    />
                    <span
                      className="h-3 w-3 rounded-full border border-[var(--ws-border)]"
                      style={{ backgroundColor: featuredPalette.accent }}
                    />
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ws-text)] leading-tight">
                  {featured.label}
                </h2>
                <p className="text-sm sm:text-base text-[var(--ws-text-secondary)] leading-relaxed">
                  {featured.description}
                </p>
                {featured.fontPairing ? (
                  <p className="text-xs text-[var(--ws-text-muted)]">
                    Tipografi: {featured.fontPairing}
                  </p>
                ) : null}
                <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                  <Link
                    href={`/dashboard?template=${encodeURIComponent(featured.slug)}`}
                    className="ws-btn-primary min-h-[44px] justify-center whitespace-nowrap"
                  >
                    Pilih Desain Ini
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link
                    href={`/templates/${featured.slug}`}
                    className="ws-btn-secondary min-h-[44px] justify-center whitespace-nowrap"
                  >
                    Lihat pratinjau penuh
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 md:pb-24">
          <TemplateCatalogBrowser items={items} renderActions={renderActions} />
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

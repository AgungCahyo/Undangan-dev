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
          className="inline-flex items-center gap-1.5 min-h-[44px] font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap"
        >
          <Eye size={14} aria-hidden="true" />
          Lihat contoh
        </Link>
        <Link
          href={`/dashboard?template=${encodeURIComponent(item.slug)}`}
          className="inline-flex items-center gap-1.5 min-h-[44px] font-body text-sm font-medium text-[var(--accent-text)] hover:text-[var(--text-primary)] whitespace-nowrap transition-colors"
        >
          Pilih desain
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </>
    ),
    []
  );

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <PublicHeader active="templates" />

      <main className="flex-1">
        {/* Curatorial Collection Masthead */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-12 md:pt-14 md:pb-16 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--border)] pb-8">
            <div className="space-y-2.5 max-w-2xl">
              <p className="font-body text-xs tracking-[0.16em] text-[var(--accent)]">
                Katalog Desain KalaNikah
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-light tracking-tight leading-[1.08] text-[var(--text-primary)]">
                Koleksi desain yang dirancang untuk dikenang.
              </h1>
            </div>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed max-w-sm">
              Coba seluruh desain secara gratis. Warna, foto, dan lagu tetap bisa diganti kapan saja
              tanpa kehilangan data.
            </p>
          </div>

          {/* Editorial Spotlight Plate */}
          {featured && featuredPalette ? (
            <div className="grid gap-8 lg:grid-cols-12 items-center rounded-[var(--radius-surface)] bg-[var(--surface-linen)] p-5 sm:p-8 lg:p-10">
              <Link
                href={`/templates/${featured.slug}`}
                className="lg:col-span-7 block group overflow-hidden rounded-[var(--radius-control)] aspect-[4/3] bg-[var(--bg-secondary)]"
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
                <div className="flex items-center justify-between gap-2 font-body text-xs text-[var(--text-tertiary)]">
                  <span>
                    Sorotan · {TEMPLATE_CATEGORY_LABELS[featured.category]} · {featuredPalette.label}
                  </span>
                  <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                    <span
                      className="h-3 w-3 border border-[var(--border)]"
                      style={{ backgroundColor: featuredPalette.bgPrimary }}
                    />
                    <span
                      className="h-3 w-3 border border-[var(--border)]"
                      style={{ backgroundColor: featuredPalette.accent }}
                    />
                  </span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)] leading-tight">
                  {featured.label}
                </h2>
                <p className="font-body text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  {featured.description}
                </p>
                {featured.fontPairing ? (
                  <p className="font-body text-xs text-[var(--text-tertiary)]">
                    Tipografi: {featured.fontPairing}
                  </p>
                ) : null}
                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <Link
                    href={`/dashboard?template=${encodeURIComponent(featured.slug)}`}
                    className="btn-editorial-filled !w-auto !py-2.5 !px-6 min-h-[46px] inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    Pilih Desain Ini
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link
                    href={`/templates/${featured.slug}`}
                    className="inline-flex items-center min-h-[44px] font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap"
                  >
                    Lihat pratinjau penuh
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 md:pb-24">
          <TemplateCatalogBrowser items={items} renderActions={renderActions} />
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

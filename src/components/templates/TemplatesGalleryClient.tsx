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
          className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] text-sm font-semibold text-[var(--ed-ink,var(--ws-text))] hover:text-[var(--ed-primary,var(--accent-text))] whitespace-nowrap transition-colors"
        >
          <Eye size={14} aria-hidden="true" />
          Lihat contoh
        </Link>
        <Link
          href={`/dashboard?template=${encodeURIComponent(item.slug)}`}
          className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[38px] text-sm font-semibold text-[var(--ed-primary,var(--accent-text))] hover:underline underline-offset-4 whitespace-nowrap transition-colors"
        >
          Pakai desain
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </>
    ),
    []
  );

  return (
    <div className="kn-editorial kn-paper-grain min-h-screen bg-[var(--ed-canvas)] text-[var(--ed-ink)] flex flex-col">
      <PublicHeader active="templates" />

      <main className="flex-1 overflow-x-clip">
        {/* Dramatic Velvet Claret Collection Masthead */}
        <section className="relative bg-[var(--ed-primary)] kn-paper-grain-dark text-[#fdf8f1] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/templates/heritage-corner-scroll.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute top-0 right-0 w-44 opacity-15 invert"
          />
          <div className="ed-container py-10 md:py-16 grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#f0cfa0]">
                Galeri Koleksi KalaNikah · {items.length} Desain
              </p>
              <h1
                className="font-display leading-[1.04] tracking-[-0.028em] text-[#fdf8f1]"
                style={{ fontSize: "clamp(2.25rem, 4.5vw, 3.85rem)" }}
              >
                Pilih suasana yang paling{" "}
                <em className="italic font-normal text-[#f2d28b]">menggambarkan</em> cerita kalian.
              </h1>
              <p className="text-sm sm:text-base text-[#ebd9d5] leading-relaxed max-w-lg">
                Coba semua desain secara gratis. Foto, lagu berlirik, dan tulisan bisa Anda pindah
                kapan saja tanpa mengetik ulang.
              </p>
            </div>

            {featured && featuredPalette ? (
              <div className="lg:col-span-6">
                <div className="rounded-[18px] bg-[#fbf6ed] text-[#1e1512] p-4 sm:p-5 grid sm:grid-cols-12 gap-5 items-center kn-print-shadow sm:rotate-[1deg] hover:rotate-0 transition-transform duration-300">
                  <Link
                    href={`/templates/${featured.slug}`}
                    className="sm:col-span-6 block overflow-hidden rounded-[12px] aspect-[4/3] bg-[var(--ed-linen)]"
                    style={{ backgroundColor: featuredPalette.bgSecondary }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolvePreviewImageUrl(featured.previewImage, 640)}
                      alt={`Edisi unggulan ${featured.label}`}
                      width={640}
                      height={480}
                      fetchPriority="high"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="sm:col-span-6 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--ed-ink-muted)]">
                      <span>Sorotan · {TEMPLATE_CATEGORY_LABELS[featured.category]}</span>
                      <span className="inline-flex items-center gap-1" aria-hidden="true">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-[var(--ed-rule-strong)]"
                          style={{ backgroundColor: featuredPalette.bgPrimary }}
                        />
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-[var(--ed-rule-strong)]"
                          style={{ backgroundColor: featuredPalette.accent }}
                        />
                      </span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl leading-tight text-[var(--ed-ink)]">
                      {featured.label}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--ed-ink-soft)] line-clamp-2 leading-relaxed">
                      {featured.description}
                    </p>
                    <div className="pt-1 flex flex-wrap gap-2">
                      <Link
                        href={`/dashboard?template=${encodeURIComponent(featured.slug)}`}
                        className="ed-btn-primary !min-h-[42px] !px-4 !text-xs"
                      >
                        Pakai Desain
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                      <Link
                        href={`/templates/${featured.slug}`}
                        className="inline-flex items-center min-h-[42px] px-2 text-xs font-semibold text-[var(--ed-primary)] underline underline-offset-4"
                      >
                        Pratinjau
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section className="ed-container py-12 md:py-16">
          <TemplateCatalogBrowser items={items} renderActions={renderActions} />
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

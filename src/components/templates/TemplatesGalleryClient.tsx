"use client";

import { useCallback } from "react";
import Link from "next/link";
import { ArrowRight, Eye } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { TemplateCatalogBrowser } from "./TemplateCatalogBrowser";
import type { PublicTemplateSummary } from "./TemplateCatalogCard";

export type { PublicTemplateSummary };

export function TemplatesGalleryClient({
  items,
}: {
  items: readonly PublicTemplateSummary[];
}) {
  const renderActions = useCallback(
    (item: PublicTemplateSummary) => (
      <>
        <Link href={`/templates/${item.slug}`} className="btn-editorial-sm min-h-[44px]">
          <Eye size={13} aria-hidden="true" />
          Lihat Contoh
        </Link>
        <Link
          href={`/dashboard?template=${encodeURIComponent(item.slug)}`}
          className="btn-editorial-filled inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-2.5 !px-4 min-h-[44px]"
        >
          Pilih Desain Ini
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      </>
    ),
    []
  );

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <PublicHeader active="templates" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 md:py-12 space-y-8">
        <section className="max-w-2xl space-y-3">
          <p className="eyebrow text-[var(--accent)]">Siap Pakai &amp; Dapat Disesuaikan</p>
          <h1 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
            Pilih Desain Undangan
          </h1>
          <p className="font-body text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Pilih tampilan yang paling cocok dengan suasana acara Anda. Warna, foto, dan lagu tetap
            bisa diubah kapan saja setelahnya.
          </p>
        </section>

        <TemplateCatalogBrowser items={items} renderActions={renderActions} />
      </main>
      <PublicFooter />
    </div>
  );
}

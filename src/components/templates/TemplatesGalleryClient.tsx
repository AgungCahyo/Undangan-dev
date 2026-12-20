"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Eye } from "lucide-react";
import { themes } from "@/src/data/theme";
import type { TemplateCategory, StarterTemplateKey } from "@/src/modules/invitations/templates-catalog";

export interface PublicTemplateSummary {
  key: StarterTemplateKey;
  slug: string;
  label: string;
  tagline: string;
  description: string;
  category: TemplateCategory;
  theme: keyof typeof themes;
  previewImage: string;
  highlights: readonly string[];
  displayPair: string;
  displayDate: string;
}

const CATEGORIES: Array<{ key: "all" | TemplateCategory; label: string }> = [
  { key: "all", label: "Semua Koleksi" },
  { key: "editorial", label: "Editorial" },
  { key: "botanical", label: "Botanical" },
  { key: "minimal", label: "Minimalis" },
  { key: "classic", label: "Klasik" },
];

export function TemplatesGalleryClient({
  items,
}: {
  items: readonly PublicTemplateSummary[];
}) {
  const [category, setCategory] = useState<"all" | TemplateCategory>("all");

  const filtered = useMemo(() => {
    if (category === "all") return items;
    return items.filter((item) => item.category === category);
  }, [items, category]);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">PXLB Studio</p>
            <h1 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
              Koleksi Template Undangan
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="btn-editorial whitespace-nowrap shrink-0 !w-auto !py-2 !px-4"
            >
              Dashboard Saya
            </Link>
            <Link
              href="/login"
              className="btn-editorial-filled whitespace-nowrap shrink-0 !w-auto !py-2 !px-4"
            >
              Masuk / Daftar
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-10">
        <section className="max-w-2xl space-y-3">
          <p className="eyebrow text-[var(--accent)]">Siap Pakai & Dapat Disesuaikan</p>
          <p className="font-body text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Pilih desain undangan digital yang sesuai dengan karakter acara Anda. Setiap template mendukung manajemen tamu pribadi, konfirmasi RSVP, buku ucapan, kalender acara, dan PhotoBooth interaktif.
          </p>
        </section>

        <nav
          aria-label="Filter kategori template"
          className="flex items-center gap-2 overflow-x-auto border-b border-[var(--border-subtle)] pb-4"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategory(cat.key)}
              className={`whitespace-nowrap shrink-0 px-4 py-2 font-body text-xs uppercase tracking-[0.16em] border transition-colors ${
                category === cat.key
                  ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]"
                  : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border)]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </nav>

        {filtered.length === 0 ? (
          <p className="py-12 text-center font-body text-sm text-[var(--text-secondary)]">
            Belum ada template pada kategori ini.
          </p>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              const palette = themes[item.theme];
              return (
                <article
                  key={item.slug}
                  className="border border-[var(--border)] bg-[var(--bg-elevated)] flex flex-col justify-between"
                >
                  <div>
                    <div
                      className="relative aspect-[4/3] overflow-hidden border-b border-[var(--border-subtle)]"
                      style={{ backgroundColor: palette.bgSecondary }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewImage}
                        alt={item.label}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <div
                        className="absolute inset-0 flex flex-col justify-end p-5 text-white"
                        style={{
                          background: `linear-gradient(to top, ${palette.overlay}cc 0%, transparent 65%)`,
                        }}
                      >
                        <p className="font-body text-[10px] uppercase tracking-[0.2em] opacity-85">
                          {item.tagline}
                        </p>
                        <p className="font-display text-2xl italic leading-tight mt-0.5">
                          {item.displayPair}
                        </p>
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-xl text-[var(--text-primary)]">
                          {item.label}
                        </h2>
                        <span className="inline-flex items-center gap-1.5 font-body text-xs text-[var(--text-tertiary)]">
                          <span
                            aria-hidden
                            className="inline-block h-2.5 w-2.5 border border-[var(--border)]"
                            style={{ backgroundColor: palette.accent }}
                          />
                          {palette.label}
                        </span>
                      </div>

                      <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                        {item.description}
                      </p>

                      <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                        {item.highlights.join(" · ")}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 py-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <Link
                      href={`/templates/${item.slug}`}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-[var(--border)] px-3.5 py-2 font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                    >
                      <Eye size={13} />
                      Pratinjau
                    </Link>

                    <Link
                      href={`/dashboard?template=${encodeURIComponent(item.slug)}`}
                      className="btn-editorial-filled inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-2 !px-4"
                    >
                      Gunakan Template
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

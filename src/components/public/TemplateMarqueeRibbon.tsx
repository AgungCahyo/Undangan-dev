"use client";

import Link from "next/link";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import type { PublicTemplateSummary } from "@/src/components/templates/TemplateCatalogCard";
import { themes } from "@/src/data/theme";
import { TEMPLATE_CATEGORY_LABELS } from "@/src/modules/invitations/templates-catalog";

export function TemplateMarqueeRibbon({
  items,
}: {
  items: readonly PublicTemplateSummary[];
}) {
  // Duplicate once for seamless compositor-only infinite loop
  const doubled = [...items, ...items];

  return (
    <div
      className="kn-marquee-shell relative w-full overflow-hidden py-5"
      aria-label="Galeri berjalan koleksi desain undangan"
    >
      <div className="kn-marquee-track gap-4 sm:gap-5 px-2">
        {doubled.map((item, idx) => {
          const palette = themes[item.theme];
          const isClone = idx >= items.length;
          return (
            <Link
              key={`${item.slug}-${idx}`}
              href={`/templates/${item.slug}`}
              tabIndex={isClone ? -1 : undefined}
              aria-hidden={isClone ? true : undefined}
              className={`group shrink-0 w-[200px] sm:w-[240px] block rounded-[12px] bg-[#fffdf9] border border-[var(--ed-rule)] p-2 kn-print-shadow transition-transform duration-200 hover:-translate-y-1.5 ${
                idx % 2 === 0 ? "-rotate-[1deg]" : "rotate-[1.2deg]"
              } hover:rotate-0`}
            >
              <div
                className="aspect-[4/3] overflow-hidden rounded-[8px]"
                style={{ backgroundColor: palette.bgSecondary }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvePreviewImageUrl(item.previewImage, 384)}
                  alt={isClone ? "" : `Desain ${item.label}`}
                  width={384}
                  height={288}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
              <div className="pt-2.5 pb-1 px-1 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-base leading-tight text-[var(--ed-ink)] truncate">
                    {item.label}
                  </p>
                  <p className="text-xs text-[var(--ed-ink-muted)] truncate">
                    {TEMPLATE_CATEGORY_LABELS[item.category]}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 shrink-0" aria-hidden="true">
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-[var(--ed-rule-strong)]"
                    style={{ backgroundColor: palette.bgPrimary }}
                  />
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-[var(--ed-rule-strong)]"
                    style={{ backgroundColor: palette.accent }}
                  />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

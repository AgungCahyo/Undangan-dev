"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Monitor, Smartphone, Tablet } from "lucide-react";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import { themes } from "@/src/data/theme";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import { resolveTemplateDesignSystem } from "@/src/templates/registry";

interface TemplatePreviewClientProps {
  slug: string;
  label: string;
  tagline: string;
  document: InvitationDocumentV1;
  returnContext?: "public" | "dashboard" | "business";
}

export function TemplatePreviewClient({
  slug,
  label,
  tagline,
  document,
  returnContext = "public",
}: TemplatePreviewClientProps) {
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const designSystem = resolveTemplateDesignSystem(document);
  const backHref =
    returnContext === "dashboard"
      ? "/dashboard?view=templates"
      : returnContext === "business"
        ? "/business/dashboard?tab=create"
        : "/templates";
  const backLabel =
    returnContext === "dashboard"
      ? "Kembali ke Dashboard"
      : returnContext === "business"
        ? "Kembali ke Reseller"
        : "Semua Template";
  const useTemplateHref =
    returnContext === "business"
      ? `/business/dashboard?tab=create&template=${encodeURIComponent(slug)}`
      : `/dashboard?template=${encodeURIComponent(slug)}`;

  const palette = themes[designSystem.appearance.defaultTheme] ?? themes.gold;

  return (
    <div className="min-h-screen bg-[#f1ebe2] text-[#1e1814] flex flex-col">
      <header className="sticky top-0 z-[60] border-b border-[#342b25] bg-[#1b1613] text-[#f7f3ec]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-nowrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1">
            <Link
              href={backHref}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] px-2.5 sm:px-3.5 rounded-[6px] border border-[#3c312a] text-[#cfc3b5] hover:text-[#f7f3ec] hover:border-[#8e7c6a] font-body text-xs whitespace-nowrap shrink-0 transition-colors"
              aria-label={backLabel}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span className="hidden sm:inline">{backLabel}</span>
            </Link>
            <div className="min-w-0 flex items-center gap-3">
              <span className="hidden md:inline-flex items-center gap-1 shrink-0" aria-hidden="true">
                <span
                  className="h-3 w-3 rounded-full border border-white/30"
                  style={{ backgroundColor: palette.bgPrimary }}
                />
                <span
                  className="h-3 w-3 rounded-full border border-white/30"
                  style={{ backgroundColor: palette.accent }}
                />
              </span>
              <div className="min-w-0">
                <p className="font-display text-xl sm:text-2xl font-medium leading-tight truncate text-[#f7f3ec]">
                  {label}
                </p>
                <p className="font-body text-xs text-[#bfb4a6] truncate hidden sm:block">
                  {tagline} · {designSystem.typography.displayFontName} &amp; {designSystem.typography.bodyFontName}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className="hidden sm:inline-flex rounded-[6px] border border-[#3c312a] bg-white/[0.04] overflow-hidden p-0.5 gap-0.5"
              role="group"
              aria-label="Ukuran layar pratinjau"
            >
              {[
                { key: "desktop" as const, label: "Desktop", icon: Monitor },
                { key: "tablet" as const, label: "Tablet", icon: Tablet },
                { key: "mobile" as const, label: "Mobile", icon: Smartphone },
              ].map((item) => {
                const Icon = item.icon;
                const active = viewport === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewport(item.key)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3 py-1.5 min-h-[34px] rounded-[4px] font-body text-xs transition-colors ${
                      active
                        ? "bg-[#f7f3ec] text-[#1b1613] font-medium"
                        : "text-[#bfb4a6] hover:text-[#f7f3ec]"
                    }`}
                  >
                    <Icon size={13} aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <Link
              href={useTemplateHref}
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 px-4 lg:px-5 py-2 min-h-[44px] sm:min-h-[38px] rounded-[6px] bg-[#f7f3ec] text-[#1b1613] hover:bg-[#e5d9c9] font-body text-xs font-semibold transition-colors"
            >
              <span className="lg:hidden">Pakai</span>
              <span className="hidden lg:inline">Pakai Desain Ini</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex justify-center p-0 sm:p-6">
        <div
          className={`relative isolate bg-[var(--bg-primary)] transition-[max-width] duration-200 overflow-y-auto overflow-x-clip h-[calc(100dvh-65px)] sm:h-[calc(100dvh-109px)] ${
            viewport === "mobile"
              ? "w-full max-w-[390px] sm:rounded-[10px] sm:border border-[#d6cbc0] shadow-[0_18px_48px_-20px_rgba(30,24,20,0.3)]"
              : viewport === "tablet"
                ? "w-full max-w-[768px] sm:rounded-[10px] sm:border border-[#d6cbc0] shadow-[0_18px_48px_-20px_rgba(30,24,20,0.3)]"
                : "w-full max-w-none"
          }`}
        >
          <DocumentRenderer
            key={`tpl-preview-${slug}-${viewport}`}
            document={document}
            guestName="Tamu Kehormatan"
            photoBoothPlacement="outside"
            previewViewport={viewport}
            renderMode="preview"
            isPreview
            containedInFrame
            applyDocumentTheme
          />
        </div>
      </div>
    </div>
  );
}

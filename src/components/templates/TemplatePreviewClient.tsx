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
    <div className="min-h-screen bg-[var(--surface-linen)] text-[var(--text-primary)] flex flex-col">
      <header className="sticky top-0 z-[60] border-b border-[var(--surface-ink-border)] bg-[var(--surface-ink)] text-[var(--surface-ink-fg)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex flex-nowrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1">
            <Link
              href={backHref}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] px-2.5 sm:px-3.5 border border-[var(--surface-ink-border)] text-[var(--surface-ink-muted)] hover:text-[var(--surface-ink-fg)] hover:border-[var(--accent-muted)] font-body text-xs whitespace-nowrap shrink-0 transition-colors"
              aria-label={backLabel}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span className="hidden sm:inline">{backLabel}</span>
            </Link>
            <div className="min-w-0 flex items-center gap-3">
              <span className="hidden md:inline-flex items-center gap-1 shrink-0" aria-hidden="true">
                <span
                  className="h-3.5 w-3.5 border border-white/25"
                  style={{ backgroundColor: palette.bgPrimary }}
                />
                <span
                  className="h-3.5 w-3.5 border border-white/25"
                  style={{ backgroundColor: palette.accent }}
                />
              </span>
              <div className="min-w-0">
                <p className="font-display text-lg sm:text-xl font-light leading-tight truncate text-[var(--surface-ink-fg)]">
                  {label}
                </p>
                <p className="font-body text-xs text-[var(--surface-ink-muted)] truncate hidden sm:block">
                  {tagline} · {designSystem.typography.displayFontName} &amp; {designSystem.typography.bodyFontName}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className="hidden sm:inline-flex border border-[var(--surface-ink-border)] bg-black/20"
              role="group"
              aria-label="Ukuran layar pratinjau"
            >
              {[
                { key: "desktop" as const, label: "Desktop", icon: Monitor },
                { key: "tablet" as const, label: "Tablet", icon: Tablet },
                { key: "mobile" as const, label: "Mobile", icon: Smartphone },
              ].map((item, idx) => {
                const Icon = item.icon;
                const active = viewport === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewport(item.key)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3 py-1.5 min-h-[38px] font-body text-xs transition-colors ${
                      idx > 0 ? "border-l border-[var(--surface-ink-border)]" : ""
                    } ${
                      active
                        ? "bg-[var(--surface-ink-fg)] text-[var(--surface-ink)] font-medium"
                        : "text-[var(--surface-ink-muted)] hover:text-[var(--surface-ink-fg)]"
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
              className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 px-3.5 lg:px-5 py-2 min-h-[44px] sm:min-h-[40px] bg-[var(--surface-ink-fg)] text-[var(--surface-ink)] hover:bg-[var(--accent-muted)] font-body text-xs font-medium tracking-[0.06em] transition-colors"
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
              ? "w-full max-w-[390px] sm:border border-[var(--border)] shadow-lg"
              : viewport === "tablet"
                ? "w-full max-w-[768px] sm:border border-[var(--border)] shadow-lg"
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

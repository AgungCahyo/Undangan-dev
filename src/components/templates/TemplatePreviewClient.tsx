"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Monitor, Smartphone, Tablet } from "lucide-react";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import { resolveTemplateDesignSystem } from "@/src/templates/registry";

interface TemplatePreviewClientProps {
  slug: string;
  label: string;
  tagline: string;
  document: InvitationDocumentV1;
}

export function TemplatePreviewClient({
  slug,
  label,
  tagline,
  document,
}: TemplatePreviewClientProps) {
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const designSystem = resolveTemplateDesignSystem(document);

  return (
    <div
      style={{ "--kn-preview-header-h": "53px" } as React.CSSProperties}
      className="min-h-screen bg-[var(--bg-secondary)] text-[var(--text-primary)] flex flex-col"
    >
      <header className="sticky top-0 z-[60] border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex flex-nowrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <Link
              href="/templates"
              className="btn-editorial-sm min-h-[36px] min-w-[36px] !px-2.5 sm:!px-3.5 shrink-0"
              aria-label="Kembali ke semua template"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span className="hidden sm:inline">Semua Template</span>
            </Link>
            <div className="min-w-0">
              <p className="font-display text-base sm:text-xl leading-tight truncate text-[var(--text-primary)]">
                {label}
              </p>
              <p className="font-body text-xs text-[var(--text-tertiary)] truncate hidden sm:block">
                {tagline} · {designSystem.typography.displayFontName} &amp; {designSystem.typography.bodyFontName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className="hidden sm:inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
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
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3 py-1.5 min-h-[36px] font-body text-xs transition-colors ${
                      idx > 0 ? "border-l border-[var(--border)]" : ""
                    } ${
                      active
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon size={13} aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <Link
              href={`/dashboard?template=${encodeURIComponent(slug)}`}
              className="btn-editorial-filled inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-2 !px-3 lg:!px-4 min-h-[36px] sm:min-h-[38px]"
            >
              <span className="lg:hidden">Gunakan</span>
              <span className="hidden lg:inline">Gunakan Template</span>
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <div className="flex-1 flex justify-center p-0 sm:p-6">
        <div
          className={`bg-[var(--bg-primary)] transition-[max-width] duration-200 overflow-x-hidden ${
            viewport === "mobile"
              ? "w-full max-w-[390px] border border-[var(--border)]"
              : viewport === "tablet"
                ? "w-full max-w-[768px] border border-[var(--border)]"
                : "w-full max-w-none"
          }`}
        >
          <DocumentRenderer
            document={document}
            guestName="Tamu Kehormatan"
            photoBoothPlacement="outside"
            previewViewport={viewport}
            renderMode="preview"
            isPreview
            applyDocumentTheme
          />
        </div>
      </div>
    </div>
  );
}

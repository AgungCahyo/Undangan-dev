"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Monitor, Smartphone } from "lucide-react";
import { DocumentRenderer } from "@/src/components/invitation/DocumentRenderer";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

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
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");

  return (
    <div className="min-h-screen bg-[var(--bg-secondary)] text-[var(--text-primary)] flex flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link
              href="/templates"
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 font-body text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft size={14} />
              Semua Template
            </Link>
            <div className="min-w-0">
              <p className="font-display text-xl truncate text-[var(--text-primary)]">
                {label}
              </p>
              <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
                {tagline} · {document.theme.name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex border border-[var(--border)]">
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3 py-1.5 font-body text-xs ${
                  viewport === "desktop"
                    ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <Monitor size={13} />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3 py-1.5 font-body text-xs border-l border-[var(--border)] ${
                  viewport === "mobile"
                    ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <Smartphone size={13} />
                Mobile 390px
              </button>
            </div>

            <Link
              href={`/dashboard?template=${encodeURIComponent(slug)}`}
              className="btn-editorial-filled inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-2 !px-4"
            >
              Gunakan Template Ini
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </header>

      <div className="flex-1 flex justify-center p-0 sm:p-6">
        <div
          className={`bg-[var(--bg-primary)] transition-all duration-300 overflow-x-hidden ${
            viewport === "mobile"
              ? "w-full max-w-[390px] border border-[var(--border)]"
              : "w-full max-w-none"
          }`}
        >
          <DocumentRenderer
            document={document}
            invitationSlug={slug}
            guestName="Tamu Kehormatan"
            photoBoothPlacement="outside"
            applyDocumentTheme
          />
        </div>
      </div>
    </div>
  );
}

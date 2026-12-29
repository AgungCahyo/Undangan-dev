"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight, Monitor, Smartphone, Tablet, X } from "lucide-react";
import { stopAllActiveAudio } from "@/src/lib/audio-coordinator";
import { LoadingRows } from "@/src/components/ui/primitives";
import type { TemplateCatalogItem } from "@/src/modules/invitations/templates-catalog";
import type { PublicTemplateSummary } from "./TemplateCatalogCard";

const DocumentRenderer = dynamic(
  () => import("@/src/components/invitation/DocumentRenderer").then((m) => m.DocumentRenderer),
  { loading: () => <LoadingRows rows={6} /> }
);

interface TemplatePreviewModalProps {
  template: PublicTemplateSummary | null;
  onClose: () => void;
  onUseTemplate: (template: PublicTemplateSummary) => void;
  useTemplateLabel?: string;
}

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hasAttribute("aria-hidden") && el.offsetParent !== null);
}

/**
 * In-context modal preview reusing the single canonical DocumentRenderer.
 * Preserves dashboard scroll position, active filters, and create-form inputs
 * while lazily loading the full template document on demand.
 */
export function TemplatePreviewModal({
  template,
  onClose,
  onUseTemplate,
  useTemplateLabel = "Gunakan Template",
}: TemplatePreviewModalProps) {
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [screen, setScreen] = useState<"cover" | "content">("cover");
  const [loadedState, setLoadedState] = useState<{
    slug: string;
    item: TemplateCatalogItem | null;
    error: boolean;
  } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const activeSlug = template?.slug ?? null;

  useEffect(() => {
    if (!activeSlug) return;
    let active = true;

    void import("@/src/modules/invitations/templates-catalog")
      .then((mod) => {
        if (!active) return;
        const found = mod.getTemplateCatalogItem(activeSlug) ?? null;
        setLoadedState({ slug: activeSlug, item: found, error: !found });
      })
      .catch(() => {
        if (!active) return;
        setLoadedState({ slug: activeSlug, item: null, error: true });
      });

    return () => {
      active = false;
      stopAllActiveAudio({ resetTime: true });
    };
  }, [activeSlug]);

  useEffect(() => {
    if (!activeSlug) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const focusables = getFocusableElements(panelRef.current);
      if (focusables.length > 0) {
        focusables[0]!.focus();
      } else {
        panelRef.current?.focus();
      }
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        stopAllActiveAudio({ resetTime: true });
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab") {
        const focusables = getFocusableElements(panelRef.current);
        if (focusables.length === 0) return;
        const first = focusables[0]!;
        const last = focusables[focusables.length - 1]!;
        if (e.shiftKey) {
          if (document.activeElement === first || !panelRef.current?.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !panelRef.current?.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      stopAllActiveAudio({ resetTime: true });
      previousFocusRef.current?.focus();
    };
  }, [activeSlug]);

  if (!template) return null;

  const isCurrentLoaded = loadedState?.slug === template.slug;
  const catalogItem = isCurrentLoaded ? loadedState.item : null;
  const loadError = isCurrentLoaded && loadedState.error;

  const handleClose = () => {
    stopAllActiveAudio({ resetTime: true });
    onClose();
  };

  const handleUse = () => {
    stopAllActiveAudio({ resetTime: true });
    onUseTemplate(template);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau template ${template.label}`}
      className="fixed inset-0 z-[70] bg-black/70 flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] px-0 sm:p-4 md:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="w-full max-w-6xl mx-auto flex-1 min-h-0 bg-[var(--bg-elevated)] border-0 sm:border border-[var(--border)] flex flex-col overflow-hidden shadow-xl focus:outline-none"
      >
        <header className="shrink-0 px-3 sm:px-5 py-2.5 sm:py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 sm:gap-3 bg-[var(--bg-elevated)]">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg sm:text-xl leading-tight truncate text-[var(--text-primary)]">
              {template.label}
            </h2>
            <p className="font-body text-xs text-[var(--text-tertiary)] truncate hidden sm:block">
              {template.tagline}
              {template.fontPairing ? ` · ${template.fontPairing}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div
              className="hidden md:inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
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
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 min-h-[36px] font-body text-xs transition-colors ${
                      idx > 0 ? "border-l border-[var(--border)]" : ""
                    } ${
                      active
                        ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon size={13} aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div
              className="inline-flex border border-[var(--border)] bg-[var(--bg-primary)]"
              role="group"
              aria-label="Tampilan awal pratinjau"
            >
              <button
                type="button"
                aria-pressed={screen === "cover"}
                onClick={() => setScreen("cover")}
                className={`min-h-[44px] sm:min-h-[36px] px-3 sm:px-2.5 font-body text-xs transition-colors ${
                  screen === "cover"
                    ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Sampul
              </button>
              <button
                type="button"
                aria-pressed={screen === "content"}
                onClick={() => setScreen("content")}
                className={`min-h-[44px] sm:min-h-[36px] px-3 sm:px-2.5 border-l border-[var(--border)] font-body text-xs transition-colors ${
                  screen === "content"
                    ? "bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Isi
              </button>
            </div>

            <button
              type="button"
              onClick={handleUse}
              className="btn-editorial-filled !w-auto !py-2 !px-3 sm:!px-4 min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 whitespace-nowrap text-xs"
            >
              <span className="sm:hidden">Gunakan</span>
              <span className="hidden sm:inline">{useTemplateLabel}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Tutup pratinjau template"
              className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] inline-flex items-center justify-center border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--text-primary)]"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="flex-1 min-h-0 overflow-hidden bg-[var(--bg-secondary)] p-0 sm:p-5 flex justify-center items-stretch">
          {loadError ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <p className="font-body text-sm text-[var(--text-secondary)]">
                Pratinjau template belum dapat dimuat saat ini.
              </p>
              <button type="button" onClick={handleClose} className="btn-editorial-sm min-h-[44px] sm:min-h-[40px]">
                Kembali ke Dashboard
              </button>
            </div>
          ) : !catalogItem ? (
            <div className="w-full max-w-3xl mx-auto p-6">
              <LoadingRows rows={6} />
            </div>
          ) : (
            <div
              className={`relative isolate h-full overflow-y-auto overflow-x-clip bg-[var(--bg-primary)] sm:border border-[var(--border)] shadow-sm transition-[max-width] duration-200 ${
                viewport === "mobile"
                  ? "w-full max-w-[390px]"
                  : viewport === "tablet"
                    ? "w-full max-w-[768px]"
                    : "w-full max-w-full"
              }`}
            >
              <DocumentRenderer
                key={`modal-${template.slug}-${viewport}-${screen}`}
                document={catalogItem.document}
                guestName="Tamu Kehormatan"
                photoBoothPlacement="outside"
                previewViewport={viewport}
                renderMode="preview"
                skipOpening={screen === "content"}
                isPreview
                containedInFrame
                applyDocumentTheme
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

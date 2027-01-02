"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Monitor, Smartphone, Tablet, X } from "lucide-react";
import { stopAllActiveAudio } from "@/src/lib/audio-coordinator";
import { LoadingRows } from "@/src/components/ui/primitives";
import { useOverlayBehavior } from "@/src/hooks/useOverlayBehavior";
import {
  BACKDROP_VARIANTS,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REDUCED_TRANSITION,
} from "@/src/lib/motion";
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
  const prefersReduced = useReducedMotion();
  const handleOverlayClose = useCallback(() => {
    stopAllActiveAudio({ resetTime: true });
    onClose();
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

  useOverlayBehavior({
    open: Boolean(activeSlug),
    containerRef: panelRef,
    onClose: handleOverlayClose,
    dismissible: true,
    lockScroll: true,
    trapFocus: true,
    autoFocus: true,
  });

  const isCurrentLoaded = template ? loadedState?.slug === template.slug : false;
  const catalogItem = isCurrentLoaded ? loadedState?.item ?? null : null;
  const loadError = isCurrentLoaded && Boolean(loadedState?.error);

  const handleClose = handleOverlayClose;

  const handleUse = () => {
    if (!template) return;
    stopAllActiveAudio({ resetTime: true });
    onUseTemplate(template);
  };

  return (
    <AnimatePresence>
      {template ? (
        <motion.div
          key="template-preview-backdrop"
          variants={BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          transition={prefersReduced ? MOTION_REDUCED_TRANSITION : undefined}
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau template ${template.label}`}
          className={`fixed inset-0 z-[70] bg-black/70 flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] px-0 sm:p-4 md:p-6 ${
            prefersReduced ? "" : ""
          }`}
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: prefersReduced ? 1 : 0.98, y: prefersReduced ? 0 : 14 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              transition: prefersReduced
                ? MOTION_REDUCED_TRANSITION
                : { duration: MOTION_DURATION.base, ease: MOTION_EASE.emphasis },
            }}
            exit={{
              opacity: 0,
              scale: prefersReduced ? 1 : 0.985,
              y: prefersReduced ? 0 : 10,
              transition: prefersReduced
                ? MOTION_REDUCED_TRANSITION
                : { duration: MOTION_DURATION.fast, ease: MOTION_EASE.exit },
            }}
            className="w-full max-w-6xl mx-auto flex-1 min-h-0 bg-[#fffdf9] border-0 sm:border sm:rounded-[22px] border-[var(--ws-border,#d8c6ae)] flex flex-col overflow-hidden shadow-[0_28px_72px_-20px_rgba(20,14,12,0.55)] focus:outline-none"
          >
        <header className="shrink-0 px-3.5 sm:px-5 py-3 border-b border-[var(--ws-border-subtle,#e7d8c3)] flex flex-wrap items-center justify-between gap-2 sm:gap-3 bg-[#faf3e8]">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl sm:text-2xl font-medium leading-tight truncate text-[#1e1512]">
              {template.label}
            </h2>
            <p className="font-body text-xs text-[#6c5b50] truncate hidden sm:block">
              {template.tagline}
              {template.fontPairing ? ` · ${template.fontPairing}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div
              className="hidden md:inline-flex rounded-full border border-[#d8c6ae] bg-[#fffdf9] p-0.5 gap-0.5"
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
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-1.5 min-h-[34px] rounded-full font-body text-xs transition-colors ${
                      active
                        ? "bg-[#5c1f24] text-[#fdf8f1] font-semibold"
                        : "text-[#4a3d35] hover:text-[#1e1512]"
                    }`}
                  >
                    <Icon size={13} aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div
              className="inline-flex rounded-[8px] border border-[var(--border)] bg-[var(--bg-primary)] p-0.5 gap-0.5"
              role="group"
              aria-label="Tampilan awal pratinjau"
            >
              <button
                type="button"
                aria-pressed={screen === "cover"}
                onClick={() => setScreen("cover")}
                className={`min-h-[40px] sm:min-h-[34px] px-3 sm:px-2.5 rounded-[6px] font-body text-xs transition-colors ${
                  screen === "cover"
                    ? "bg-[var(--ws-primary,var(--text-primary))] text-white font-medium"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Sampul
              </button>
              <button
                type="button"
                aria-pressed={screen === "content"}
                onClick={() => setScreen("content")}
                className={`min-h-[40px] sm:min-h-[34px] px-3 sm:px-2.5 rounded-[6px] font-body text-xs transition-colors ${
                  screen === "content"
                    ? "bg-[var(--ws-primary,var(--text-primary))] text-white font-medium"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Isi
              </button>
            </div>

            <button
              type="button"
              onClick={handleUse}
              className="btn-editorial-filled !w-auto !py-2 !px-3.5 sm:!px-4 min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 whitespace-nowrap text-xs"
            >
              <span className="sm:hidden">Gunakan</span>
              <span className="hidden sm:inline">{useTemplateLabel}</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Tutup pratinjau template"
              className="min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] rounded-[8px] inline-flex items-center justify-center border border-[var(--border)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors"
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
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

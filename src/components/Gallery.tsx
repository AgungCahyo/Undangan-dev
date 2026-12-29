"use client";

import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { SectionHeader } from "@/src/components/ui/SectionHeader";
import { easeOut, fadeUp, scaleIn, viewportOnce } from "@/src/lib/motion";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import { useInvitationRuntime } from "@/src/context/InvitationRuntimeContext";
import type { GalleryLayoutVariant, MediaStyleData } from "@/src/modules/invitations/schema";

const layoutClasses = [
  "col-span-2 row-span-2 md:col-span-7 md:row-span-2 aspect-[3/4] md:aspect-auto md:min-h-[420px]",
  "col-span-1 md:col-span-5 aspect-square md:aspect-auto md:min-h-[200px]",
  "col-span-1 md:col-span-5 aspect-[4/5] md:aspect-auto md:min-h-[200px]",
  "col-span-1 md:col-span-4 aspect-square md:aspect-auto md:min-h-[180px]",
  "col-span-1 md:col-span-4 aspect-[3/4] md:aspect-auto md:min-h-[240px]",
  "col-span-2 md:col-span-4 aspect-[16/9] md:aspect-auto md:min-h-[180px]",
];

export interface GallerySectionItem {
  id: string | number;
  src: string;
  alt: string;
  aspect?: "tall" | "square" | "wide";
  mediaStyle?: MediaStyleData;
}

export interface GalleryProps {
  sectionLabel?: string;
  layoutVariant?: GalleryLayoutVariant;
  items?: GallerySectionItem[];
}

export function resolveGalleryAspectClass(aspect?: "tall" | "square" | "wide"): string {
  if (aspect === "tall") return "aspect-[3/4]";
  if (aspect === "wide") return "aspect-[16/10]";
  return "aspect-square";
}

export function GalleryCarouselView({
  gallery,
  onOpenLightbox,
}: {
  gallery: GallerySectionItem[];
  onOpenLightbox: (index: number) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = gallery.length > 0 ? Math.min(activeIndex, gallery.length - 1) : 0;
  const activePhoto = gallery[safeIndex];
  if (!activePhoto) return null;
  const mediaCss = buildMediaStyleCss(activePhoto.mediaStyle);
  const activeSrc = activePhoto.src?.trim() || "";
  const activeBlur = activeSrc ? getBlurDataURL(activeSrc) : undefined;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="relative">
        <button
          type="button"
          disabled={!activeSrc}
          onClick={() => activeSrc && onOpenLightbox(safeIndex)}
          aria-label={`Buka ${activePhoto.alt || "foto galeri"}`}
          className={`relative block w-full overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)] cursor-pointer ${
            mediaCss.hasAspectOverride ? "" : "aspect-[4/3] md:aspect-[16/10]"
          }`}
          style={mediaCss.containerStyle}
        >
          {activeSrc ? (
            <Image
              src={activeSrc}
              alt={activePhoto.alt || "Foto galeri"}
              fill
              className="object-cover object-top"
              style={mediaCss.imgStyle}
              sizes="(max-width: 768px) 100vw, 80vw"
              placeholder={activeBlur ? "blur" : "empty"}
              blurDataURL={activeBlur}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-4 text-center">
              <span className="font-body text-xs text-[var(--text-tertiary)]">
                Foto belum diunggah
              </span>
            </div>
          )}
        </button>

        {gallery.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev <= 0 ? gallery.length - 1 : prev - 1))
              }
              aria-label="Slide foto sebelumnya"
              className="absolute left-3 top-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center bg-[var(--bg-elevated)]/90 border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev >= gallery.length - 1 ? 0 : prev + 1))
              }
              aria-label="Slide foto berikutnya"
              className="absolute right-3 top-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center bg-[var(--bg-elevated)]/90 border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            {gallery.map((photo, idx) => {
              const thumbSrc = photo.src?.trim() || "";
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Pilih foto ${idx + 1}`}
                  aria-current={idx === safeIndex}
                  className={`relative h-12 w-14 shrink-0 overflow-hidden border transition-all bg-[var(--muted)] ${
                    idx === safeIndex
                      ? "border-[var(--accent)] ring-1 ring-[var(--accent)] opacity-100"
                      : "border-[var(--border)] opacity-60 hover:opacity-100"
                  }`}
                >
                  {thumbSrc ? (
                    <Image
                      src={thumbSrc}
                      alt={photo.alt || "Foto galeri"}
                      fill
                      className="object-cover"
                      sizes="60px"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-[9px] text-[var(--text-tertiary)]">
                      {idx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <span className="eyebrow tabular-nums shrink-0">
            {safeIndex + 1} / {gallery.length}
          </span>
        </div>
      )}
    </div>
  );
}

export function Gallery({
  sectionLabel = "Galeri",
  layoutVariant,
  items,
}: GalleryProps = {}) {
  const { renderMode = "published" } = useInvitationRuntime();
  const isEditorMode = renderMode === "editor";
  const gallery: GallerySectionItem[] = items ?? invitation.gallery;
  const [rawSelectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedIndex = isEditorMode ? null : rawSelectedIndex;
  const openLightbox = (index: number) => {
    if (isEditorMode) return;
    setSelectedIndex(index);
  };

  const handlePrevious = useCallback(() => {
    setSelectedIndex((current) => {
      if (current === null) return null;
      return current === 0 ? gallery.length - 1 : current - 1;
    });
  }, [gallery.length]);

  const handleNext = useCallback(() => {
    setSelectedIndex((current) => {
      if (current === null) return null;
      return current === gallery.length - 1 ? 0 : current + 1;
    });
  }, [gallery.length]);

  useEffect(() => {
    if (selectedIndex === null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIndex(null);
      if (e.key === "ArrowLeft") handlePrevious();
      if (e.key === "ArrowRight") handleNext();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedIndex, handlePrevious, handleNext]);

  return (
    <section
      id="gallery"
      data-kn-render-mode={renderMode}
      className="section bg-[var(--bg-secondary)]"
    >
      <div className="section-inner">
        <SectionHeader label={sectionLabel} />

        {gallery.length === 0 ? (
          <p className="text-center font-body text-sm text-[var(--text-tertiary)]">
            Galeri foto akan segera ditambahkan.
          </p>
        ) : layoutVariant === "carousel" ? (
          <GalleryCarouselView gallery={gallery} onOpenLightbox={openLightbox} />
        ) : layoutVariant === "masonry" ? (
          <div className="columns-2 md:columns-3 gap-4 md:gap-6 space-y-4 md:space-y-6">
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const src = photo.src?.trim() || "";
              const blurUrl = src ? getBlurDataURL(src) : undefined;
              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  initial={isEditorMode ? false : "hidden"}
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: isEditorMode ? 0 : index * 0.05 }}
                  disabled={!src}
                  onClick={() => src && openLightbox(index)}
                  className={`relative block w-full break-inside-avoid overflow-hidden bg-[var(--muted)] group cursor-pointer ${
                    mediaCss.hasAspectOverride ? "" : resolveGalleryAspectClass(photo.aspect)
                  }`}
                  style={mediaCss.containerStyle}
                  aria-label={`Lihat ${photo.alt || "foto galeri"}`}
                >
                  {src ? (
                    <Image
                      src={src}
                      alt={photo.alt || "Foto galeri"}
                      fill
                      className="object-cover object-top transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
                      style={mediaCss.imgStyle}
                      sizes="(max-width: 768px) 50vw, 33vw"
                      placeholder={blurUrl ? "blur" : "empty"}
                      blurDataURL={blurUrl}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center px-3 text-center">
                      <span className="font-body text-xs text-[var(--text-tertiary)]">
                        Foto belum diunggah
                      </span>
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-12 gap-4 md:gap-6 auto-rows-min">
            {gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const src = photo.src?.trim() || "";
              const blurUrl = src ? getBlurDataURL(src) : undefined;
              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  initial={isEditorMode ? false : "hidden"}
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: isEditorMode ? 0 : index * 0.07 }}
                  disabled={!src}
                  onClick={() => src && openLightbox(index)}
                  className={`relative overflow-hidden bg-[var(--muted)] group cursor-pointer ${
                    layoutClasses[index % layoutClasses.length]
                  }`}
                  style={mediaCss.containerStyle}
                  aria-label={`Lihat ${photo.alt || "foto galeri"}`}
                >
                  {src ? (
                    <Image
                      src={src}
                      alt={photo.alt || "Foto galeri"}
                      fill
                      className="object-cover object-top transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
                      style={mediaCss.imgStyle}
                      sizes={
                        index === 0
                          ? "(max-width: 768px) 100vw, 50vw"
                          : "(max-width: 768px) 50vw, 25vw"
                      }
                      placeholder={blurUrl ? "blur" : "empty"}
                      blurDataURL={blurUrl}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center px-3 text-center">
                      <span className="font-body text-xs text-[var(--text-tertiary)]">
                        Foto belum diunggah
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-[var(--foreground)]/0 group-hover:bg-[var(--foreground)]/8 transition-colors duration-500" />
                </motion.button>
              );
            })}
          </div>
        )}

        <AnimatePresence>
          {selectedIndex !== null && gallery[selectedIndex]?.src?.trim() && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => setSelectedIndex(null)}
              className="fixed inset-0 bg-[var(--overlay)]/92 z-50 flex items-center justify-center p-4 pt-[max(4rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] md:p-10"
              role="dialog"
              aria-modal="true"
              aria-label="Galeri foto"
            >
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-3 md:right-6 h-11 w-11 inline-flex items-center justify-center text-[var(--background)]/85 hover:text-[var(--background)] bg-black/30 rounded-full transition-colors z-10"
                aria-label="Tutup galeri"
              >
                <X size={24} strokeWidth={1.5} />
              </button>
              <motion.div
                initial="hidden"
                animate="visible"
                exit="hidden"
                variants={scaleIn}
                transition={easeOut}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-4xl"
              >
                <div className="relative w-full aspect-[4/5] md:aspect-[3/2] max-h-[75dvh] bg-[var(--muted)]">
                  <Image
                    src={gallery[selectedIndex].src}
                    alt={gallery[selectedIndex].alt}
                    fill
                    className="object-cover object-top"
                    sizes="100vw"
                    priority
                    placeholder={getBlurDataURL(gallery[selectedIndex].src) ? "blur" : "empty"}
                    blurDataURL={getBlurDataURL(gallery[selectedIndex].src)}
                  />
                </div>

                <button
                  type="button"
                  onClick={handlePrevious}
                  className="absolute left-1 md:-left-14 top-1/2 -translate-y-1/2 h-11 w-11 inline-flex items-center justify-center rounded-full bg-black/30 md:bg-transparent text-[var(--background)]/80 hover:text-[var(--background)] transition-colors"
                  aria-label="Foto sebelumnya"
                >
                  <ChevronLeft size={28} strokeWidth={1.5} />
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="absolute right-1 md:-right-14 top-1/2 -translate-y-1/2 h-11 w-11 inline-flex items-center justify-center rounded-full bg-black/30 md:bg-transparent text-[var(--background)]/80 hover:text-[var(--background)] transition-colors"
                  aria-label="Foto berikutnya"
                >
                  <ChevronRight size={28} strokeWidth={1.5} />
                </button>

                <p className="text-center text-[var(--background)]/50 eyebrow mt-6">
                  {selectedIndex + 1} / {gallery.length}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

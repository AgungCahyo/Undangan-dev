"use client";

import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { invitation } from "@/src/data/invitation";
import { getBlurDataURL } from "@/src/data/blur-placeholders";
import { SectionHeader } from "@/src/components/ui/SectionHeader";
import {
  Gallery,
  GalleryCarouselView,
  resolveGalleryAspectClass,
  type GalleryProps,
  type GallerySectionItem,
} from "@/src/components/Gallery";
import { easeOut, fadeUp, scaleIn, viewportOnce } from "@/src/lib/motion";
import { buildMediaStyleCss } from "@/src/modules/invitations/styles";
import type { TemplateArchetype } from "../types";

function useGalleryLightbox(items?: GallerySectionItem[]) {
  const gallery: GallerySectionItem[] = items ?? invitation.gallery;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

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

  return { gallery, selectedIndex, setSelectedIndex, handlePrevious, handleNext };
}

function LightboxModal({
  gallery,
  selectedIndex,
  onClose,
  onPrev,
  onNext,
}: {
  gallery: GallerySectionItem[];
  selectedIndex: number | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <AnimatePresence>
      {selectedIndex !== null && gallery[selectedIndex] && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 bg-[var(--overlay)]/92 z-50 flex items-center justify-center p-4 md:p-10"
          role="dialog"
          aria-modal="true"
          aria-label="Photo gallery lightbox"
        >
          <motion.div
            initial="hidden"
            animate="visible"
            exit="hidden"
            variants={scaleIn}
            transition={easeOut}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute -top-10 md:-top-12 right-0 text-[var(--background)]/75 hover:text-[var(--background)] transition-colors"
              aria-label="Tutup galeri"
            >
              <X size={24} strokeWidth={1.5} />
            </button>
            <div className="relative w-full aspect-[4/5] md:aspect-[3/2] max-h-[75vh] bg-[var(--muted)]">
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
              onClick={onPrev}
              className="absolute left-0 md:-left-14 top-1/2 -translate-y-1/2 text-[var(--background)]/65 hover:text-[var(--background)] p-2"
              aria-label="Foto sebelumnya"
            >
              <ChevronLeft size={28} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={onNext}
              className="absolute right-0 md:-right-14 top-1/2 -translate-y-1/2 text-[var(--background)]/65 hover:text-[var(--background)] p-2"
              aria-label="Foto berikutnya"
            >
              <ChevronRight size={28} strokeWidth={1.5} />
            </button>
            <p className="text-center text-[var(--background)]/60 eyebrow mt-5 tabular-nums">
              {selectedIndex + 1} / {gallery.length}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SharedMasonryGrid({
  gallery,
  onSelect,
  dataKnRole,
}: {
  gallery: GallerySectionItem[];
  onSelect: (idx: number) => void;
  dataKnRole?: string;
}) {
  return (
    <div className="columns-2 md:columns-3 gap-4 md:gap-6 space-y-4 md:space-y-6">
      {gallery.map((photo, index) => {
        const mediaCss = buildMediaStyleCss(photo.mediaStyle);
        return (
          <motion.button
            key={photo.id}
            type="button"
            data-kn-role={dataKnRole}
            initial="hidden"
            whileInView="visible"
            viewport={viewportOnce}
            variants={fadeUp}
            transition={{ ...easeOut, delay: index * 0.05 }}
            onClick={() => onSelect(index)}
            aria-label={`Buka ${photo.alt}`}
            className={`relative block w-full break-inside-avoid overflow-hidden bg-[var(--muted)] cursor-pointer ${
              mediaCss.hasAspectOverride ? "" : resolveGalleryAspectClass(photo.aspect)
            }`}
            style={mediaCss.containerStyle}
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              className="object-cover object-top transition-transform duration-700"
              style={mediaCss.imgStyle}
              sizes="(max-width: 768px) 50vw, 33vw"
              placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
              blurDataURL={getBlurDataURL(photo.src)}
            />
          </motion.button>
        );
      })}
    </div>
  );
}

function BotanicalGallery({ sectionLabel = "Galeri", layoutVariant, items }: GalleryProps) {
  const lb = useGalleryLightbox(items);
  return (
    <section id="gallery" className="section bg-[var(--bg-secondary)]">
      <div className="section-inner">
        <div className="text-center mb-10 md:mb-14 space-y-2">
          <p className="eyebrow">{sectionLabel}</p>
        </div>
        {layoutVariant === "carousel" ? (
          <GalleryCarouselView gallery={lb.gallery} onOpenLightbox={lb.setSelectedIndex} />
        ) : layoutVariant === "masonry" ? (
          <SharedMasonryGrid
            gallery={lb.gallery}
            onSelect={lb.setSelectedIndex}
            dataKnRole="botanical-photo"
          />
        ) : (
          <div
            data-kn-role="botanical-gallery-grid"
            className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6 items-end"
          >
            {lb.gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  data-kn-role="botanical-photo"
                  initial="hidden"
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: index * 0.06 }}
                  onClick={() => lb.setSelectedIndex(index)}
                  aria-label={`Buka ${photo.alt}`}
                  className={`relative overflow-hidden bg-[var(--muted)] w-full cursor-pointer ${
                    mediaCss.hasAspectOverride
                      ? ""
                      : index === 0 && layoutVariant !== "grid"
                        ? "aspect-[3/4] col-span-2 md:col-span-1"
                        : "aspect-[4/5]"
                  }`}
                  style={mediaCss.containerStyle}
                >
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    className="object-cover object-top transition-transform duration-700"
                    style={mediaCss.imgStyle}
                    sizes="(max-width: 768px) 50vw, 33vw"
                    placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
                    blurDataURL={getBlurDataURL(photo.src)}
                  />
                </motion.button>
              );
            })}
          </div>
        )}
        <LightboxModal
          gallery={lb.gallery}
          selectedIndex={lb.selectedIndex}
          onClose={() => lb.setSelectedIndex(null)}
          onPrev={lb.handlePrevious}
          onNext={lb.handleNext}
        />
      </div>
    </section>
  );
}

function ModernGallery({ sectionLabel = "Galeri", layoutVariant, items }: GalleryProps) {
  const lb = useGalleryLightbox(items);
  return (
    <section id="gallery" className="section bg-[var(--bg-primary)]">
      <div className="section-inner">
        <div className="flex items-end justify-between border-b border-[var(--border)] pb-4 mb-8 md:mb-10">
          <p className="eyebrow">{sectionLabel}</p>
          <span
            data-kn-role="modern-index"
            className="text-xs text-[var(--text-tertiary)] tabular-nums"
          >
            {String(lb.gallery.length).padStart(2, "0")} FOTO
          </span>
        </div>
        {layoutVariant === "carousel" ? (
          <GalleryCarouselView gallery={lb.gallery} onOpenLightbox={lb.setSelectedIndex} />
        ) : layoutVariant === "masonry" ? (
          <SharedMasonryGrid gallery={lb.gallery} onSelect={lb.setSelectedIndex} />
        ) : (
          <div
            data-kn-role="modern-gallery-grid"
            className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4"
          >
            {lb.gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  initial="hidden"
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ duration: 0.4, delay: index * 0.04 }}
                  onClick={() => lb.setSelectedIndex(index)}
                  aria-label={`Buka ${photo.alt}`}
                  className="group flex flex-col text-left cursor-pointer"
                >
                  <div
                    className={`relative ${
                      mediaCss.hasAspectOverride ? "" : "aspect-square"
                    } w-full overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)]`}
                    style={mediaCss.containerStyle}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                      style={mediaCss.imgStyle}
                      sizes="(max-width: 768px) 50vw, 33vw"
                      placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
                      blurDataURL={getBlurDataURL(photo.src)}
                    />
                  </div>
                  <span
                    data-kn-role="modern-index"
                    className="mt-2 text-[11px] text-[var(--text-tertiary)] tabular-nums"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </motion.button>
              );
            })}
          </div>
        )}
        <LightboxModal
          gallery={lb.gallery}
          selectedIndex={lb.selectedIndex}
          onClose={() => lb.setSelectedIndex(null)}
          onPrev={lb.handlePrevious}
          onNext={lb.handleNext}
        />
      </div>
    </section>
  );
}

function RomanticGallery({ sectionLabel = "Galeri", layoutVariant, items }: GalleryProps) {
  const lb = useGalleryLightbox(items);
  return (
    <section id="gallery" className="section bg-[var(--bg-secondary)]">
      <div className="section-inner">
        <SectionHeader label={sectionLabel} />
        {layoutVariant === "carousel" ? (
          <GalleryCarouselView gallery={lb.gallery} onOpenLightbox={lb.setSelectedIndex} />
        ) : layoutVariant === "masonry" ? (
          <SharedMasonryGrid
            gallery={lb.gallery}
            onSelect={lb.setSelectedIndex}
            dataKnRole="romantic-photo"
          />
        ) : (
          <div
            data-kn-role="romantic-gallery-grid"
            className={
              layoutVariant === "grid"
                ? "grid grid-cols-2 md:grid-cols-3 gap-5 md:gap-6 max-w-5xl mx-auto"
                : "grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 max-w-4xl mx-auto"
            }
          >
            {lb.gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              const isHeroSpan = layoutVariant !== "grid" && index % 3 === 0;
              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  data-kn-role="romantic-photo"
                  initial="hidden"
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: index * 0.06 }}
                  onClick={() => lb.setSelectedIndex(index)}
                  aria-label={`Buka ${photo.alt}`}
                  className={`group text-left cursor-pointer ${
                    isHeroSpan ? "md:col-span-2" : ""
                  }`}
                >
                  <div
                    className={`relative w-full overflow-hidden rounded-[6px] bg-[var(--muted)] ${
                      mediaCss.hasAspectOverride
                        ? ""
                        : isHeroSpan
                          ? "aspect-[16/9]"
                          : "aspect-[4/5]"
                    }`}
                    style={mediaCss.containerStyle}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                      style={mediaCss.imgStyle}
                      sizes={isHeroSpan ? "(max-width: 768px) 100vw, 80vw" : "45vw"}
                      placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
                      blurDataURL={getBlurDataURL(photo.src)}
                    />
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
        <LightboxModal
          gallery={lb.gallery}
          selectedIndex={lb.selectedIndex}
          onClose={() => lb.setSelectedIndex(null)}
          onPrev={lb.handlePrevious}
          onNext={lb.handleNext}
        />
      </div>
    </section>
  );
}

function GalaGallery({ sectionLabel = "Galeri", layoutVariant, items }: GalleryProps) {
  const lb = useGalleryLightbox(items);
  return (
    <section id="gallery" className="section bg-[var(--bg-secondary)]">
      <div className="section-inner">
        <div className="text-center mb-12 space-y-3">
          <p className="eyebrow">{sectionLabel}</p>
          <span className="block w-16 h-px bg-[var(--accent)] mx-auto" aria-hidden="true" />
        </div>
        {layoutVariant === "carousel" ? (
          <GalleryCarouselView gallery={lb.gallery} onOpenLightbox={lb.setSelectedIndex} />
        ) : layoutVariant === "masonry" ? (
          <SharedMasonryGrid
            gallery={lb.gallery}
            onSelect={lb.setSelectedIndex}
            dataKnRole="gala-card"
          />
        ) : (
          <div
            data-kn-role="gala-gallery-grid"
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {lb.gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  data-kn-role="gala-card"
                  initial="hidden"
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ duration: 0.6, delay: index * 0.05 }}
                  onClick={() => lb.setSelectedIndex(index)}
                  aria-label={`Buka ${photo.alt}`}
                  className="group flex flex-col text-left cursor-pointer overflow-hidden"
                >
                  <div
                    className={`relative ${
                      mediaCss.hasAspectOverride ? "" : "aspect-[4/3]"
                    } w-full bg-[var(--muted)] overflow-hidden`}
                    style={mediaCss.containerStyle}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                      style={mediaCss.imgStyle}
                      sizes="(max-width: 768px) 100vw, 50vw"
                      placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
                      blurDataURL={getBlurDataURL(photo.src)}
                    />
                  </div>
                  <div className="px-4 py-3 border-t border-[var(--border)] flex items-center justify-between gap-2 w-full">
                    <span className="text-xs text-[var(--text-secondary)] truncate">{photo.alt}</span>
                    <span className="eyebrow tabular-nums shrink-0">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
        <LightboxModal
          gallery={lb.gallery}
          selectedIndex={lb.selectedIndex}
          onClose={() => lb.setSelectedIndex(null)}
          onPrev={lb.handlePrevious}
          onNext={lb.handleNext}
        />
      </div>
    </section>
  );
}

function LuxuryGallery({ sectionLabel = "Galeri", layoutVariant, items }: GalleryProps) {
  const lb = useGalleryLightbox(items);
  return (
    <section id="gallery" className="section bg-[var(--bg-secondary)]">
      <div className="section-inner">
        <div className="text-center mb-12 md:mb-16 space-y-3">
          <p className="eyebrow">{sectionLabel}</p>
          <span className="block w-24 section-divider mx-auto" aria-hidden="true" />
        </div>
        {layoutVariant === "carousel" ? (
          <GalleryCarouselView gallery={lb.gallery} onOpenLightbox={lb.setSelectedIndex} />
        ) : layoutVariant === "masonry" ? (
          <SharedMasonryGrid
            gallery={lb.gallery}
            onSelect={lb.setSelectedIndex}
            dataKnRole="luxury-double-frame"
          />
        ) : (
          <div
            data-kn-role="luxury-gallery-grid"
            className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8"
          >
            {lb.gallery.map((photo, index) => {
              const mediaCss = buildMediaStyleCss(photo.mediaStyle);
              return (
                <motion.button
                  key={photo.id}
                  type="button"
                  data-kn-role="luxury-double-frame"
                  initial="hidden"
                  whileInView="visible"
                  viewport={viewportOnce}
                  variants={fadeUp}
                  transition={{ ...easeOut, delay: index * 0.06 }}
                  onClick={() => lb.setSelectedIndex(index)}
                  aria-label={`Buka ${photo.alt}`}
                  className="group block w-full cursor-pointer text-left"
                >
                  <div
                    data-kn-role="luxury-double-inner"
                    className="p-2 bg-[var(--bg-elevated)]"
                  >
                    <div
                      className={`relative ${
                        mediaCss.hasAspectOverride ? "" : "aspect-[4/5]"
                      } w-full overflow-hidden bg-[var(--muted)]`}
                      style={mediaCss.containerStyle}
                    >
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        fill
                        className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                        style={mediaCss.imgStyle}
                        sizes="(max-width: 768px) 100vw, 33vw"
                        placeholder={getBlurDataURL(photo.src) ? "blur" : "empty"}
                        blurDataURL={getBlurDataURL(photo.src)}
                      />
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
        <LightboxModal
          gallery={lb.gallery}
          selectedIndex={lb.selectedIndex}
          onClose={() => lb.setSelectedIndex(null)}
          onPrev={lb.handlePrevious}
          onNext={lb.handleNext}
        />
      </div>
    </section>
  );
}

export function createTemplateGalleryComponent(variant: TemplateArchetype) {
  if (variant === "editorial") return Gallery;
  if (variant === "botanical") return BotanicalGallery;
  if (variant === "modern") return ModernGallery;
  if (variant === "romantic") return RomanticGallery;
  if (variant === "gala") return GalaGallery;
  return LuxuryGallery;
}

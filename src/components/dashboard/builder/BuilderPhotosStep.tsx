"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Crop,
  ImagePlus,
  Trash2,
} from "lucide-react";
import { createDefaultSection } from "@/src/modules/editor/document-ops";
import type {
  GalleryItemData,
  GalleryLayoutVariant,
  InvitationDocumentV1,
} from "@/src/modules/invitations/schema";
import { resolveTemplateDesignSystem } from "@/src/templates/registry";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import type { PhotoEditorTarget } from "./PhotoEditorModal";
import { getPhotoAdjustmentSummary } from "./builder-helpers";
import {
  AtelierBotanicalSprig,
  AtelierCornerOrnament,
  AtelierDivider,
  AtelierPaperWash,
  AtelierWreathMedallion,
} from "@/src/components/atelier/AtelierOrnaments";

interface BuilderPhotosStepProps {
  doc: InvitationDocumentV1;
  canEdit: boolean;
  hideLayoutPicker?: boolean;
  onUpdateDocument: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onOpenPhotoEditor: (target: PhotoEditorTarget) => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
}

export function BuilderPhotosStep({
  doc,
  canEdit,
  hideLayoutPicker = false,
  onUpdateDocument,
  onOpenPhotoEditor,
  onOpenMediaPicker,
}: BuilderPhotosStepProps) {
  const activeTemplate = resolveTemplateDesignSystem(doc);
  const gallerySection = doc.sections.find((s) => s.type === "gallery");
  const imageBreakSections = doc.sections.filter((s) => s.type === "image_break");
  const galleryLayouts = activeTemplate.capabilities?.galleryLayouts ?? [];
  const [confirmDeleteGalleryId, setConfirmDeleteGalleryId] = useState<string | null>(null);

  const updateGalleryItems = (nextItems: GalleryItemData[], coalesceKey?: string) => {
    if (!gallerySection) return;
    onUpdateDocument(
      (d) => ({
        ...d,
        sections: d.sections.map((s) =>
          s.id === gallerySection.id && s.type === "gallery"
            ? { ...s, props: { ...s.props, items: nextItems } }
            : s
        ),
      }),
      coalesceKey
    );
  };

  const activateGallerySection = () => {
    onUpdateDocument((d) => {
      const existing = d.sections.find((s) => s.type === "gallery");
      if (existing) {
        return {
          ...d,
          sections: d.sections.map((s) =>
            s.id === existing.id ? { ...s, visible: true } : s
          ),
        };
      }
      const created = createDefaultSection("gallery", d);
      const closingIdx = d.sections.findIndex((s) => s.type === "closing");
      const nextSections = [...d.sections];
      if (closingIdx >= 0) {
        nextSections.splice(closingIdx, 0, created);
      } else {
        nextSections.push(created);
      }
      return { ...d, sections: nextSections };
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 sm:space-y-8" data-testid="builder-photos-step">
      <div className="ws-folio-panel relative overflow-hidden p-4 sm:p-6">
        <AtelierPaperWash variant="linen" className="opacity-[0.22] mix-blend-multiply" />
        <AtelierCornerOrnament
          variant="fern"
          position="tr"
          className="w-16 sm:w-24 opacity-[0.16] pointer-events-none"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="ws-kicker text-[var(--accent-text)]">Galeri &amp; Potret Mempelai</p>
            <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[var(--ws-text)]">
              Foto Undangan
            </h2>
            <p className="text-sm text-[var(--ws-text-secondary)]">
              Ketuk foto untuk mengganti, memotong, atau mengatur posisi wajah agar bingkai terlihat serasi.
            </p>
            <AtelierDivider variant="garland" className="max-w-[160px] opacity-55 -my-1" />
          </div>
          <AtelierBotanicalSprig
            variant="eucalyptus"
            className="hidden sm:block w-14 opacity-50 shrink-0"
          />
        </div>
      </div>

      {/* 1. Primary Couple & Cover Photos (3-col thumbnail strip on mobile) */}
      <section className="space-y-2.5 sm:space-y-4">
        <div>
          <p className="ws-kicker text-[var(--accent-text)]">Sorotan Utama</p>
          <h3 className="font-display text-lg sm:text-xl font-medium text-[var(--ws-text)]">
            Foto Utama
          </h3>
          <p className="hidden sm:block text-xs text-[var(--ws-text-muted)] mt-0.5">
            Digunakan pada sampul pembuka dan bagian profil kedua mempelai.
          </p>
        </div>

        <div className="grid gap-2.5 sm:gap-5 grid-cols-3">
          {/* Cover Photo */}
          <div className="rounded-[18px] border border-[#dcc8ad] bg-[#fffcf6] p-1.5 sm:p-4 space-y-1.5 sm:space-y-3 min-w-0 shadow-[0_10px_24px_-20px_rgba(38,24,18,0.4)]">
            <div className="aspect-[3/4] sm:aspect-[4/5] rounded-xl overflow-hidden bg-[#f4ebdc] border border-[#e6d6be] flex items-center justify-center">
              {doc.cover.image.trim() ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolvePreviewImageUrl(doc.cover.image, 640)}
                  alt="Foto sampul pembuka"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  style={{
                    objectFit: "cover",
                    objectPosition: doc.cover.mediaStyle?.objectPosition ?? "50% 50%",
                    transformOrigin: doc.cover.mediaStyle?.objectPosition ?? "center",
                    transform: `scale(${doc.cover.mediaStyle?.scale ?? 1})${
                      doc.cover.mediaStyle?.rotate ? ` rotate(${doc.cover.mediaStyle.rotate}deg)` : ""
                    }`,
                  }}
                  className="h-full w-full"
                />
              ) : (
                <div className="px-3 text-center space-y-1.5">
                  <AtelierWreathMedallion variant="crest" className="w-12 sm:w-14 mx-auto opacity-55" />
                  <p className="text-[11px] sm:text-xs text-[var(--ws-text-muted)]">
                    Belum diunggah
                  </p>
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[var(--ws-text)] truncate">
                <span className="sm:hidden">Sampul</span>
                <span className="hidden sm:inline">Sampul Pembuka</span>
              </p>
              <p className="hidden sm:block text-xs text-[var(--ws-text-muted)] truncate">
                {getPhotoAdjustmentSummary(doc.cover.mediaStyle)}
              </p>
            </div>
            {canEdit && (
              <button
                type="button"
                data-testid="adjust-cover-photo"
                onClick={() =>
                  onOpenPhotoEditor({
                    id: "cover",
                    label: "Foto Sampul Pembuka",
                    description: "Tampil pertama kali saat tamu membuka undangan",
                    url: doc.cover.image,
                    mediaStyle: doc.cover.mediaStyle,
                    recommendedAspect: "4/5",
                    onSave: (nextUrl, nextStyle) =>
                      onUpdateDocument((d) => ({
                        ...d,
                        cover: {
                          ...d.cover,
                          image: nextUrl,
                          mediaStyle: nextStyle,
                        },
                      })),
                  })
                }
                className="ws-btn-secondary w-full !min-h-[44px] !px-2 sm:!px-4 !text-xs"
              >
                <Crop size={14} aria-hidden="true" className="shrink-0" />
                <span className="sm:hidden">Atur</span>
                <span className="hidden sm:inline">Sesuaikan Foto</span>
              </button>
            )}
          </div>

          {/* Bride & Groom Portraits */}
          {(["bride", "groom"] as const).map((side) => {
            const person = doc.couple[side];
            const shortTitle =
              side === "bride"
                ? person.shortName || "Wanita"
                : person.shortName || "Pria";
            const title =
              side === "bride"
                ? `Potret ${person.shortName || "Mempelai Wanita"}`
                : `Potret ${person.shortName || "Mempelai Pria"}`;
            return (
              <div
                key={side}
                className="rounded-[18px] border border-[#dcc8ad] bg-[#fffcf6] p-1.5 sm:p-4 space-y-1.5 sm:space-y-3 min-w-0 shadow-[0_10px_24px_-20px_rgba(38,24,18,0.4)]"
              >
                <div className="aspect-[3/4] sm:aspect-[4/5] rounded-xl overflow-hidden bg-[#f4ebdc] border border-[#e6d6be] flex items-center justify-center">
                  {person.photo.trim() ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolvePreviewImageUrl(person.photo, 640)}
                      alt={title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      style={{
                        objectFit: "cover",
                        objectPosition: person.mediaStyle?.objectPosition ?? "50% 25%",
                        transformOrigin: person.mediaStyle?.objectPosition ?? "center",
                        transform: `scale(${person.mediaStyle?.scale ?? 1})${
                          person.mediaStyle?.rotate ? ` rotate(${person.mediaStyle.rotate}deg)` : ""
                        }`,
                      }}
                      className="h-full w-full"
                    />
                  ) : (
                    <div className="px-3 text-center space-y-1.5">
                      <AtelierWreathMedallion variant="crest" className="w-12 sm:w-14 mx-auto opacity-55" />
                      <p className="text-[11px] sm:text-xs text-[var(--ws-text-muted)]">
                        Belum diunggah
                      </p>
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[var(--ws-text)] truncate">
                    <span className="sm:hidden">{shortTitle}</span>
                    <span className="hidden sm:inline">{title}</span>
                  </p>
                  <p className="hidden sm:block text-xs text-[var(--ws-text-muted)] truncate">
                    {getPhotoAdjustmentSummary(person.mediaStyle)}
                  </p>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    data-testid={`adjust-${side}-photo`}
                    onClick={() =>
                      onOpenPhotoEditor({
                        id: side,
                        label: title,
                        description: "Tampil pada bagian profil mempelai",
                        url: person.photo,
                        mediaStyle: person.mediaStyle,
                        recommendedAspect: "4/5",
                        onSave: (nextUrl, nextStyle) =>
                          onUpdateDocument((d) => ({
                            ...d,
                            couple: {
                              ...d.couple,
                              [side]: {
                                ...d.couple[side],
                                photo: nextUrl,
                                mediaStyle: nextStyle,
                              },
                            },
                          })),
                      })
                    }
                    className="ws-btn-secondary w-full !min-h-[44px] !px-2 sm:!px-4 !text-xs"
                  >
                    <Crop size={14} aria-hidden="true" className="shrink-0" />
                    <span className="sm:hidden">Atur</span>
                    <span className="hidden sm:inline">Sesuaikan Foto</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Optional Image Break / Banner Photos */}
      {imageBreakSections.length > 0 && (
        <section className="space-y-3.5 border-t border-[#dfd0b8] pt-6">
          <div>
            <p className="ws-kicker text-[var(--accent-text)]">Jeda Editorial</p>
            <h3 className="font-display text-lg sm:text-xl font-medium text-[var(--ws-text)]">
              Foto Jeda / Banner
            </h3>
            <p className="text-xs text-[var(--ws-text-muted)] mt-0.5">
              Foto pemisah lebar di antara bagian undangan pada template{" "}
              {activeTemplate.displayName}.
            </p>
          </div>
          <div className="grid gap-2.5 sm:gap-4 grid-cols-2">
            {imageBreakSections.map((sec, idx) => {
              if (sec.type !== "image_break") return null;
              return (
                <div
                  key={sec.id}
                  className="rounded-[18px] border border-[#dcc8ad] bg-[#fffcf6] p-2.5 sm:p-4 space-y-2.5 sm:space-y-3 min-w-0 shadow-[0_10px_24px_-20px_rgba(38,24,18,0.4)]"
                >
                  <div className="aspect-[16/9] rounded-xl overflow-hidden bg-[#f4ebdc] border border-[#e6d6be] flex items-center justify-center">
                    {sec.props.image.trim() ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolvePreviewImageUrl(sec.props.image, 640)}
                        alt={sec.props.caption || `Banner #${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        style={{
                          objectFit: "cover",
                          objectPosition: sec.props.mediaStyle?.objectPosition ?? "50% 50%",
                          transformOrigin: sec.props.mediaStyle?.objectPosition ?? "center",
                          transform: `scale(${sec.props.mediaStyle?.scale ?? 1})${
                            sec.props.mediaStyle?.rotate
                              ? ` rotate(${sec.props.mediaStyle.rotate}deg)`
                              : ""
                          }`,
                        }}
                        className={`h-full w-full transition-opacity ${
                          sec.visible ? "" : "opacity-45"
                        }`}
                      />
                    ) : (
                      <div className="px-4 text-center space-y-1">
                        <ImagePlus size={20} className="mx-auto text-[var(--ws-text-muted)]" aria-hidden="true" />
                        <p className="text-xs text-[var(--ws-text-muted)]">
                          Banner belum diunggah
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--ws-text)] truncate">
                        Foto Banner #{idx + 1}
                      </p>
                      <p className="text-xs text-[var(--ws-text-muted)] truncate">
                        {sec.visible ? "Ditampilkan" : "Disembunyikan"} ·{" "}
                        {getPhotoAdjustmentSummary(sec.props.mediaStyle)}
                      </p>
                    </div>
                    {canEdit && (
                      <label className="inline-flex items-center gap-1.5 text-xs text-[var(--ws-text-secondary)] cursor-pointer shrink-0 min-h-[44px] sm:min-h-[36px]">
                        <input
                          type="checkbox"
                          checked={sec.visible}
                          onChange={(e) =>
                            onUpdateDocument((d) => ({
                              ...d,
                              sections: d.sections.map((s) =>
                                s.id === sec.id ? { ...s, visible: e.target.checked } : s
                              ),
                            }))
                          }
                          className="h-4 w-4 accent-[var(--ws-primary)]"
                        />
                        Tampil
                      </label>
                    )}
                  </div>
                  <input
                    id={`photo-banner-caption-${sec.id}`}
                    aria-label={`Keterangan banner ${idx + 1}`}
                    type="text"
                    disabled={!canEdit}
                    value={sec.props.caption}
                    placeholder="Keterangan singkat di atas banner (opsional)"
                    onChange={(e) =>
                      onUpdateDocument(
                        (d) => ({
                          ...d,
                          sections: d.sections.map((s) =>
                            s.id === sec.id && s.type === "image_break"
                              ? {
                                  ...s,
                                  props: { ...s.props, caption: e.target.value },
                                }
                              : s
                          ),
                        }),
                        `photos:banner:${sec.id}:caption`
                      )
                    }
                    className="ws-input !min-h-[44px] sm:!min-h-[42px] !text-base sm:!text-xs"
                  />
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPhotoEditor({
                          id: sec.id,
                          label: `Foto Banner #${idx + 1}`,
                          description: "Foto lebar pemisah antar bagian",
                          url: sec.props.image,
                          mediaStyle: sec.props.mediaStyle,
                          recommendedAspect: "16/9",
                          onSave: (nextUrl, nextStyle) =>
                            onUpdateDocument((d) => ({
                              ...d,
                              sections: d.sections.map((s) =>
                                s.id === sec.id && s.type === "image_break"
                                  ? {
                                      ...s,
                                      props: {
                                        ...s.props,
                                        image: nextUrl,
                                        mediaStyle: nextStyle,
                                      },
                                    }
                                  : s
                              ),
                            })),
                        })
                      }
                      className="ws-btn-secondary w-full !min-h-[44px] sm:!min-h-[42px] !text-xs"
                    >
                      <Crop size={13} aria-hidden="true" />
                      Sesuaikan Foto Banner
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Gallery Photos (Centralized: enable, add, caption, reorder, adjust, layout, remove) */}
      <section className="space-y-4 border-t border-[#dfd0b8] pt-6">
        {!gallerySection || gallerySection.type !== "gallery" ? (
          <div className="rounded-[20px] border border-dashed border-[#d4bfa2] bg-[#fffcf6] p-6 text-center space-y-3">
            <AtelierWreathMedallion variant="heritage" className="w-14 mx-auto opacity-60" />
            <h3 className="font-display text-xl font-medium text-[var(--ws-text)]">Galeri Foto</h3>
            <p className="text-xs text-[var(--ws-text-secondary)] max-w-md mx-auto">
              Template ini belum mengaktifkan bagian galeri. Anda dapat mengaktifkannya kapan saja
              untuk menampilkan foto pre-wedding Anda.
            </p>
            {canEdit && (
              <button
                type="button"
                onClick={activateGallerySection}
                className="ws-btn-primary !min-h-[44px] !px-5 !text-xs !rounded-full"
              >
                <ImagePlus size={14} aria-hidden="true" />
                Aktifkan Galeri Foto
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="ws-kicker text-[var(--accent-text)]">Koleksi Kenangan</p>
                <h3 className="font-display text-lg sm:text-xl font-medium text-[var(--ws-text)]">
                  Galeri Foto ({gallerySection.props.items.length})
                </h3>
                <p className="text-xs text-[var(--ws-text-muted)] mt-0.5">
                  Tambah, urutkan, beri keterangan, atau sesuaikan bingkai foto di{" "}
                  {activeTemplate.displayName}.
                </p>
              </div>
              {canEdit && gallerySection.props.items.length < 24 && (
                <button
                  type="button"
                  data-testid="add-gallery-photo"
                  onClick={() =>
                    onOpenMediaPicker("", (selectedUrl) => {
                      updateGalleryItems([
                        ...gallerySection.props.items,
                        {
                          id: `gal-${Date.now()}`,
                          src: selectedUrl,
                          alt: "",
                          aspect: "square",
                        },
                      ]);
                    })
                  }
                  className="ws-btn-primary !min-h-[44px] !px-5 !text-xs !rounded-full"
                >
                  <ImagePlus size={14} aria-hidden="true" />
                  Tambah Foto
                </button>
              )}
            </div>

            <label className="rounded-[16px] flex items-start justify-between gap-3 border border-[#dcc8ad] bg-[#fffcf6] px-4 py-3 cursor-pointer min-h-[48px]">
              <div className="min-w-0">
                <span className="block text-sm sm:text-xs font-semibold text-[var(--ws-text)]">
                  Tampilkan galeri foto
                </span>
                <span className="hidden sm:block text-xs text-[var(--ws-text-muted)] mt-0.5">
                  Sembunyikan sementara jika Anda belum ingin memajang koleksi foto pre-wedding.
                </span>
              </div>
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={gallerySection.visible}
                onChange={(e) =>
                  onUpdateDocument((d) => ({
                    ...d,
                    sections: d.sections.map((s) =>
                      s.id === gallerySection.id ? { ...s, visible: e.target.checked } : s
                    ),
                  }))
                }
                className="mt-0.5 h-5 w-5 accent-[var(--ws-primary)] shrink-0"
              />
            </label>

            <div className="grid gap-2.5 sm:gap-3.5 grid-cols-2 lg:grid-cols-3">
              {gallerySection.props.items.map((item, idx) => (
                <div
                  key={String(item.id)}
                  className="rounded-[18px] border border-[#dcc8ad] bg-[#fffcf6] p-2 sm:p-3 space-y-2 sm:space-y-2.5 min-w-0 shadow-[0_10px_24px_-20px_rgba(38,24,18,0.4)]"
                >
                  <div className="aspect-square rounded-xl overflow-hidden bg-[#f4ebdc] border border-[#e6d6be] flex items-center justify-center">
                    {item.src.trim() ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolvePreviewImageUrl(item.src, 640)}
                        alt={item.alt || `Foto Galeri #${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        style={{
                          objectFit: "cover",
                          objectPosition: item.mediaStyle?.objectPosition ?? "50% 50%",
                          transformOrigin: item.mediaStyle?.objectPosition ?? "center",
                          transform: `scale(${item.mediaStyle?.scale ?? 1})${
                            item.mediaStyle?.rotate ? ` rotate(${item.mediaStyle.rotate}deg)` : ""
                          }`,
                        }}
                        className="h-full w-full"
                      />
                    ) : (
                      <div className="px-4 text-center space-y-1.5">
                        <AtelierWreathMedallion variant="crest" className="w-12 mx-auto opacity-55" />
                        <p className="font-body text-xs text-[var(--ws-text-muted)]">
                          Foto belum dipilih
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1 min-w-0">
                    <span className="text-xs font-medium text-[var(--ws-text-secondary)] truncate tabular-nums">
                      #{idx + 1}
                      <span className="hidden sm:inline">
                        {" · "}
                        {getPhotoAdjustmentSummary(item.mediaStyle)}
                      </span>
                    </span>
                    {canEdit && (
                      <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label={`Geser foto ${idx + 1} ke atas`}
                          onClick={() => {
                            const next = [...gallerySection.props.items];
                            [next[idx - 1], next[idx]] = [next[idx]!, next[idx - 1]!];
                            updateGalleryItems(next);
                          }}
                          className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] disabled:opacity-30"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === gallerySection.props.items.length - 1}
                          aria-label={`Geser foto ${idx + 1} ke bawah`}
                          onClick={() => {
                            const next = [...gallerySection.props.items];
                            [next[idx + 1], next[idx]] = [next[idx]!, next[idx + 1]!];
                            updateGalleryItems(next);
                          }}
                          className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg text-[var(--ws-text-muted)] hover:text-[var(--ws-text)] disabled:opacity-30"
                        >
                          <ArrowDown size={14} />
                        </button>
                        {gallerySection.props.items.length > 0 &&
                          (confirmDeleteGalleryId === String(item.id) ? (
                            <div className="inline-flex items-center gap-1 pl-1">
                              <button
                                type="button"
                                onClick={() => {
                                  updateGalleryItems(
                                    gallerySection.props.items.filter((_, i) => i !== idx)
                                  );
                                  setConfirmDeleteGalleryId(null);
                                }}
                                className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg bg-red-700 text-white text-xs font-medium hover:bg-red-800"
                              >
                                Ya
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteGalleryId(null)}
                                className="min-h-[44px] sm:min-h-[36px] px-2.5 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface)] text-xs text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Hapus foto ${idx + 1}`}
                              onClick={() => {
                                const hasContent =
                                  item.src.trim().length > 0 || item.alt.trim().length > 0;
                                if (hasContent) {
                                  setConfirmDeleteGalleryId(String(item.id));
                                } else {
                                  updateGalleryItems(
                                    gallerySection.props.items.filter((_, i) => i !== idx)
                                  );
                                }
                              }}
                              className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[36px] inline-flex items-center justify-center rounded-lg text-[var(--ws-text-muted)] hover:text-red-700"
                            >
                              <Trash2 size={14} />
                            </button>
                          ))}
                      </div>
                    )}
                  </div>

                  <input
                    id={`photo-gallery-alt-${item.id}`}
                    aria-label={`Keterangan foto galeri ${idx + 1}`}
                    type="text"
                    disabled={!canEdit}
                    value={item.alt}
                    placeholder="Keterangan (opsional)"
                    onChange={(e) =>
                      updateGalleryItems(
                        gallerySection.props.items.map((g, i) =>
                          i === idx ? { ...g, alt: e.target.value } : g
                        ),
                        `photos:gal:${item.id}:alt`
                      )
                    }
                    className="ws-input !min-h-[44px] !py-1.5 !px-2.5 !text-base sm:!text-xs"
                  />

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPhotoEditor({
                          id: `gallery-${item.id}`,
                          label: `Foto Galeri #${idx + 1}`,
                          url: item.src,
                          mediaStyle: item.mediaStyle,
                          recommendedAspect:
                            item.aspect === "tall"
                              ? "4/5"
                              : item.aspect === "wide"
                                ? "16/10"
                                : "1/1",
                          onSave: (nextUrl, nextStyle) =>
                            updateGalleryItems(
                              gallerySection.props.items.map((g, i) =>
                                i === idx
                                  ? {
                                      ...g,
                                      src: nextUrl,
                                      mediaStyle: nextStyle,
                                    }
                                  : g
                              )
                            ),
                        })
                      }
                      className="ws-btn-secondary w-full !min-h-[44px] !px-2.5 !text-xs"
                    >
                      <Crop size={13} aria-hidden="true" className="shrink-0" />
                      <span className="sm:hidden">Atur / Ganti</span>
                      <span className="hidden sm:inline">Sesuaikan / Ganti</span>
                    </button>
                  )}
                </div>
              ))}
            </div>

            {!hideLayoutPicker && galleryLayouts.length > 1 && (
              <div className="space-y-2.5 border-t border-[#dfd0b8] pt-4">
                <p className="ws-kicker text-[var(--accent-text)]">
                  Susunan Galeri
                </p>
                <div className="flex flex-wrap gap-2">
                  {galleryLayouts.map((opt) => {
                    const activeVal =
                      gallerySection.props.layoutVariant ?? galleryLayouts[0]?.value;
                    const active = activeVal === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={!canEdit}
                        aria-pressed={active}
                        onClick={() =>
                          onUpdateDocument((d) => ({
                            ...d,
                            sections: d.sections.map((s) =>
                              s.id === gallerySection.id && s.type === "gallery"
                                ? {
                                    ...s,
                                    props: {
                                      ...s.props,
                                      layoutVariant: opt.value as GalleryLayoutVariant,
                                    },
                                  }
                                : s
                            ),
                          }))
                        }
                        className={`min-h-[44px] sm:min-h-[40px] px-4 py-2 rounded-full border text-xs transition-colors ${
                          active
                            ? "border-[#5c1f24] bg-[#5c1f24] text-[#fffaf2] font-semibold shadow-sm"
                            : "border-[#d6c2a5] bg-[#fffcf6] text-[var(--ws-text-secondary)] hover:bg-[#f7efe1]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

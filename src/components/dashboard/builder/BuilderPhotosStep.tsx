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

interface BuilderPhotosStepProps {
  doc: InvitationDocumentV1;
  canEdit: boolean;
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
    <div className="max-w-5xl mx-auto space-y-8" data-testid="builder-photos-step">
      <div className="space-y-1.5">
        <h2 className="font-display text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
          Pusat Pengelolaan Foto
        </h2>
        <p className="font-body text-sm text-[var(--text-secondary)] max-w-2xl">
          Semua foto undangan dikelola dari satu tempat. Ketuk &ldquo;Sesuaikan Foto&rdquo; pada
          foto mana pun untuk mengganti, memotong, memperbesar, atau memposisikan fokus wajah.
        </p>
      </div>

      {/* 1. Primary Couple & Cover Photos */}
      <section className="space-y-3.5">
        <div>
          <h3 className="font-body text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
            Foto Utama Undangan
          </h3>
          <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5">
            Digunakan pada sampul pembuka dan bagian profil kedua mempelai.
          </p>
        </div>

        <div className="grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-3">
          {/* Cover Photo */}
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-3">
            <div className="aspect-[4/5] overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)] flex items-center justify-center">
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
                    transform: `scale(${doc.cover.mediaStyle?.scale ?? 1})${
                      doc.cover.mediaStyle?.rotate ? ` rotate(${doc.cover.mediaStyle.rotate}deg)` : ""
                    }`,
                  }}
                  className="h-full w-full"
                />
              ) : (
                <div className="px-4 text-center space-y-1.5">
                  <ImagePlus size={22} className="mx-auto text-[var(--text-tertiary)]" aria-hidden="true" />
                  <p className="font-body text-xs text-[var(--text-tertiary)]">
                    Foto sampul belum diunggah
                  </p>
                </div>
              )}
            </div>
            <div>
              <p className="font-body text-sm font-semibold text-[var(--text-primary)]">
                Sampul Pembuka
              </p>
              <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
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
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 border border-[var(--text-primary)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] transition-colors"
              >
                <Crop size={14} aria-hidden="true" />
                Sesuaikan Foto
              </button>
            )}
          </div>

          {/* Bride & Groom Portraits */}
          {(["bride", "groom"] as const).map((side) => {
            const person = doc.couple[side];
            const title =
              side === "bride"
                ? `Potret ${person.shortName || "Mempelai Wanita"}`
                : `Potret ${person.shortName || "Mempelai Pria"}`;
            return (
              <div
                key={side}
                className="border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-3"
              >
                <div className="aspect-[4/5] overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)] flex items-center justify-center">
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
                        transform: `scale(${person.mediaStyle?.scale ?? 1})${
                          person.mediaStyle?.rotate ? ` rotate(${person.mediaStyle.rotate}deg)` : ""
                        }`,
                      }}
                      className="h-full w-full"
                    />
                  ) : (
                    <div className="px-4 text-center space-y-1.5">
                      <ImagePlus size={22} className="mx-auto text-[var(--text-tertiary)]" aria-hidden="true" />
                      <p className="font-body text-xs text-[var(--text-tertiary)]">
                        Foto belum diunggah
                      </p>
                    </div>
                  )}
                </div>
                <div>
                  <p className="font-body text-sm font-semibold text-[var(--text-primary)] truncate">
                    {title}
                  </p>
                  <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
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
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-1.5 border border-[var(--text-primary)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--bg-primary)] transition-colors"
                  >
                    <Crop size={14} aria-hidden="true" />
                    Sesuaikan Foto
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Optional Image Break / Banner Photos */}
      {imageBreakSections.length > 0 && (
        <section className="space-y-3.5 border-t border-[var(--border-subtle)] pt-6">
          <div>
            <h3 className="font-body text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              Foto Jeda / Banner
            </h3>
            <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5">
              Foto pemisah lebar di antara bagian undangan pada template{" "}
              {activeTemplate.displayName}.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {imageBreakSections.map((sec, idx) => {
              if (sec.type !== "image_break") return null;
              return (
                <div
                  key={sec.id}
                  className="border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-3"
                >
                  <div className="aspect-[16/9] overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)] flex items-center justify-center">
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
                        <ImagePlus size={20} className="mx-auto text-[var(--text-tertiary)]" aria-hidden="true" />
                        <p className="font-body text-xs text-[var(--text-tertiary)]">
                          Banner belum diunggah
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-body text-sm font-semibold text-[var(--text-primary)] truncate">
                        Foto Banner #{idx + 1}
                      </p>
                      <p className="font-body text-xs text-[var(--text-tertiary)] truncate">
                        {sec.visible ? "Ditampilkan" : "Disembunyikan"} ·{" "}
                        {getPhotoAdjustmentSummary(sec.props.mediaStyle)}
                      </p>
                    </div>
                    {canEdit && (
                      <label className="inline-flex items-center gap-1.5 font-body text-xs text-[var(--text-secondary)] cursor-pointer shrink-0 min-h-[36px]">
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
                          className="h-4 w-4 accent-[var(--accent)]"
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
                    className="input-box !min-h-[42px] !text-base sm:!text-xs"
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
                      className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)]"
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
      <section className="space-y-4 border-t border-[var(--border-subtle)] pt-6">
        {!gallerySection || gallerySection.type !== "gallery" ? (
          <div className="border border-dashed border-[var(--border)] bg-[var(--bg-elevated)] p-6 text-center space-y-3">
            <h3 className="font-display text-xl text-[var(--text-primary)]">Galeri Foto</h3>
            <p className="font-body text-xs text-[var(--text-secondary)] max-w-md mx-auto">
              Template ini belum mengaktifkan bagian galeri. Anda dapat mengaktifkannya kapan saja
              untuk menampilkan foto pre-wedding Anda.
            </p>
            {canEdit && (
              <button
                type="button"
                onClick={activateGallerySection}
                className="min-h-[44px] px-5 inline-flex items-center justify-center gap-1.5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90"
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
                <h3 className="font-body text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  Galeri Foto ({gallerySection.props.items.length})
                </h3>
                <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5">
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
                  className="min-h-[44px] px-4 inline-flex items-center gap-1.5 bg-[var(--text-primary)] text-[var(--bg-primary)] font-body text-xs font-medium hover:opacity-90 transition-opacity"
                >
                  <ImagePlus size={14} aria-hidden="true" />
                  Tambah Foto
                </button>
              )}
            </div>

            <label className="flex items-start justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 cursor-pointer min-h-[48px]">
              <div className="min-w-0">
                <span className="block font-body text-xs font-semibold text-[var(--text-primary)]">
                  Tampilkan galeri foto di undangan
                </span>
                <span className="block font-body text-[11px] text-[var(--text-tertiary)] mt-0.5">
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
                className="mt-0.5 h-4 w-4 accent-[var(--accent)] shrink-0"
              />
            </label>

            <div className="grid gap-3.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {gallerySection.props.items.map((item, idx) => (
                <div
                  key={String(item.id)}
                  className="border border-[var(--border)] bg-[var(--bg-elevated)] p-3 space-y-2.5"
                >
                  <div className="aspect-square overflow-hidden bg-[var(--muted)] border border-[var(--border-subtle)] flex items-center justify-center">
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
                          transform: `scale(${item.mediaStyle?.scale ?? 1})${
                            item.mediaStyle?.rotate ? ` rotate(${item.mediaStyle.rotate}deg)` : ""
                          }`,
                        }}
                        className="h-full w-full"
                      />
                    ) : (
                      <div className="px-4 text-center space-y-1">
                        <ImagePlus size={20} className="mx-auto text-[var(--text-tertiary)]" aria-hidden="true" />
                        <p className="font-body text-xs text-[var(--text-tertiary)]">
                          Foto belum dipilih
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-body text-xs font-medium text-[var(--text-secondary)] truncate tabular-nums">
                      #{idx + 1} · {getPhotoAdjustmentSummary(item.mediaStyle)}
                    </span>
                    {canEdit && (
                      <div className="inline-flex items-center shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label={`Geser foto ${idx + 1} ke atas`}
                          onClick={() => {
                            const next = [...gallerySection.props.items];
                            [next[idx - 1], next[idx]] = [next[idx]!, next[idx - 1]!];
                            updateGalleryItems(next);
                          }}
                          className="min-h-[40px] min-w-[36px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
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
                          className="min-h-[40px] min-w-[36px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-[var(--text-primary)] disabled:opacity-30"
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
                                className="min-h-[36px] px-2 bg-red-700 text-white font-body text-[11px] font-medium hover:bg-red-800"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteGalleryId(null)}
                                className="min-h-[36px] px-2 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
                              className="min-h-[40px] min-w-[36px] inline-flex items-center justify-center text-[var(--text-tertiary)] hover:text-red-700"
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
                    placeholder="Keterangan singkat foto (opsional)"
                    onChange={(e) =>
                      updateGalleryItems(
                        gallerySection.props.items.map((g, i) =>
                          i === idx ? { ...g, alt: e.target.value } : g
                        ),
                        `photos:gal:${item.id}:alt`
                      )
                    }
                    className="input-box !min-h-[42px] !py-1.5 !text-base sm:!text-xs"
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
                      className="min-h-[40px] w-full inline-flex items-center justify-center gap-1.5 border border-[var(--border)] bg-[var(--bg-primary)] font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
                    >
                      <Crop size={12} aria-hidden="true" />
                      Sesuaikan / Ganti
                    </button>
                  )}
                </div>
              ))}
            </div>

            {galleryLayouts.length > 1 && (
              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                <p className="font-body text-xs font-semibold text-[var(--text-primary)]">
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
                        className={`min-h-[40px] px-3.5 py-2 border font-body text-xs transition-colors ${
                          active
                            ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)] font-medium"
                            : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--border)]"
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

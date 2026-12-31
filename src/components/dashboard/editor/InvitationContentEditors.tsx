"use client";

import { ImagePlus, Plus, Trash2 } from "lucide-react";
import type {
  EventItemData,
  GalleryItemData,
  GiftMethodData,
  InvitationDocumentV1,
  StoryItemData,
} from "@/src/modules/invitations/schema";

interface InvitationContentEditorsProps {
  draftDoc: InvitationDocumentV1;
  canEdit: boolean;
  onUpdateDraft: (
    updater: (prev: InvitationDocumentV1) => InvitationDocumentV1,
    coalesceKey?: string
  ) => void;
  onOpenMediaPicker: (currentUrl: string, onSelect: (url: string) => void) => void;
}

export function InvitationContentEditors({
  draftDoc,
  canEdit,
  onUpdateDraft,
  onOpenMediaPicker,
}: InvitationContentEditorsProps) {
  const eventsSection = draftDoc.sections.find((s) => s.type === "events");
  const storySection = draftDoc.sections.find((s) => s.type === "story");
  const gallerySection = draftDoc.sections.find((s) => s.type === "gallery");
  const giftSection = draftDoc.sections.find((s) => s.type === "digital_gift");

  const updateEventsItems = (nextItems: EventItemData[], coalesceKey?: string) => {
    if (!eventsSection) return;
    onUpdateDraft(
      (d) => ({
        ...d,
        sections: d.sections.map((s) =>
          s.id === eventsSection.id && s.type === "events"
            ? { ...s, props: { ...s.props, items: nextItems } }
            : s
        ),
      }),
      coalesceKey
    );
  };

  const updateStoryItems = (
    nextItems: StoryItemData[],
    subtitle?: string,
    coalesceKey?: string
  ) => {
    if (!storySection) return;
    onUpdateDraft(
      (d) => ({
        ...d,
        sections: d.sections.map((s) =>
          s.id === storySection.id && s.type === "story"
            ? {
                ...s,
                props: {
                  ...s.props,
                  items: nextItems,
                  ...(subtitle !== undefined ? { subtitle } : {}),
                },
              }
            : s
        ),
      }),
      coalesceKey
    );
  };

  const updateGalleryItems = (nextItems: GalleryItemData[]) => {
    if (!gallerySection) return;
    onUpdateDraft((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === gallerySection.id && s.type === "gallery"
          ? { ...s, props: { ...s.props, items: nextItems } }
          : s
      ),
    }));
  };

  const updateGiftProps = (
    patch: Partial<{ note: string; revealedSubtitle: string; methods: GiftMethodData[] }>
  ) => {
    if (!giftSection) return;
    onUpdateDraft((d) => ({
      ...d,
      sections: d.sections.map((s) =>
        s.id === giftSection.id && s.type === "digital_gift"
          ? { ...s, props: { ...s.props, ...patch } }
          : s
      ),
    }));
  };

  return (
    <div className="space-y-6">
      {eventsSection && eventsSection.type === "events" && (
        <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow text-[var(--accent)]">Jadwal Acara</p>
              <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5">
                Menentukan tampilan section Acara serta file kalender .ics undangan ini.
              </p>
            </div>
            {canEdit && eventsSection.props.items.length < 6 && (
              <button
                type="button"
                onClick={() =>
                  updateEventsItems([
                    ...eventsSection.props.items,
                    {
                      id: `event-${Date.now()}`,
                      title: "",
                      dateISO: draftDoc.wedding.date,
                      dayName: "",
                      times: [{ label: "", value: "" }],
                      venue: "",
                      address: "",
                      mapsUrl: "",
                      rsvpEnabled: false,
                    },
                  ])
                }
                className="btn-editorial inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-1.5 !px-3.5"
              >
                <Plus size={13} />
                Tambah Acara
              </button>
            )}
          </div>

          <div className="space-y-5">
            {eventsSection.props.items.map((item, idx) => (
              <div
                key={item.id}
                className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-lg text-[var(--text-primary)]">
                    Acara #{idx + 1}
                  </span>
                  {canEdit && eventsSection.props.items.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateEventsItems(eventsSection.props.items.filter((_, i) => i !== idx))
                      }
                      className="inline-flex items-center gap-1 font-body text-xs text-[var(--text-tertiary)] hover:text-red-700"
                    >
                      <Trash2 size={13} />
                      Hapus
                    </button>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="eyebrow block mb-1">Nama Acara</label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={item.title}
                      onChange={(e) =>
                        updateEventsItems(
                          eventsSection.props.items.map((ev, i) =>
                            i === idx ? { ...ev, title: e.target.value } : ev
                          )
                        )
                      }
                      className="input-editorial"
                    />
                  </div>
                  <div>
                    <label className="eyebrow block mb-1">Tanggal (YYYY-MM-DD)</label>
                    <input
                      type="date"
                      disabled={!canEdit}
                      value={item.dateISO}
                      onChange={(e) =>
                        updateEventsItems(
                          eventsSection.props.items.map((ev, i) =>
                            i === idx ? { ...ev, dateISO: e.target.value } : ev
                          )
                        )
                      }
                      className="input-editorial w-full max-w-full min-w-0"
                    />
                  </div>
                  <div>
                    <label className="eyebrow block mb-1">Nama Hari</label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={item.dayName}
                      onChange={(e) =>
                        updateEventsItems(
                          eventsSection.props.items.map((ev, i) =>
                            i === idx ? { ...ev, dayName: e.target.value } : ev
                          )
                        )
                      }
                      className="input-editorial"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="eyebrow block mb-1">Nama Lokasi / Gedung</label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={item.venue}
                      onChange={(e) =>
                        updateEventsItems(
                          eventsSection.props.items.map((ev, i) =>
                            i === idx ? { ...ev, venue: e.target.value } : ev
                          )
                        )
                      }
                      className="input-editorial"
                    />
                  </div>
                  <div>
                    <label className="eyebrow block mb-1">Tautan Google Maps</label>
                    <input
                      type="url"
                      disabled={!canEdit}
                      value={item.mapsUrl}
                      onChange={(e) =>
                        updateEventsItems(
                          eventsSection.props.items.map((ev, i) =>
                            i === idx ? { ...ev, mapsUrl: e.target.value } : ev
                          )
                        )
                      }
                      className="input-editorial"
                    />
                  </div>
                </div>

                <div>
                  <label className="eyebrow block mb-1">Alamat Lengkap</label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={item.address}
                    onChange={(e) =>
                      updateEventsItems(
                        eventsSection.props.items.map((ev, i) =>
                          i === idx ? { ...ev, address: e.target.value } : ev
                        )
                      )
                    }
                    className="input-editorial"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="eyebrow">Jam Pelaksanaan</label>
                    {canEdit && item.times.length < 4 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateEventsItems(
                            eventsSection.props.items.map((ev, i) =>
                              i === idx
                                ? {
                                    ...ev,
                                    times: [...ev.times, { label: "", value: "" }],
                                  }
                                : ev
                            )
                          )
                        }
                        className="font-body text-xs text-[var(--accent)] hover:underline"
                      >
                        + Tambah Sesi Waktu
                      </button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {item.times.map((t, tIdx) => (
                      <div key={`${item.id}-time-${tIdx}`} className="flex items-center gap-2">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={t.label}
                          onChange={(e) =>
                            updateEventsItems(
                              eventsSection.props.items.map((ev, i) =>
                                i === idx
                                  ? {
                                      ...ev,
                                      times: ev.times.map((slot, si) =>
                                        si === tIdx ? { ...slot, label: e.target.value } : slot
                                      ),
                                    }
                                  : ev
                              )
                            )
                          }
                          placeholder="Label"
                          className="input-editorial w-1/3"
                        />
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={t.value}
                          onChange={(e) =>
                            updateEventsItems(
                              eventsSection.props.items.map((ev, i) =>
                                i === idx
                                  ? {
                                      ...ev,
                                      times: ev.times.map((slot, si) =>
                                        si === tIdx ? { ...slot, value: e.target.value } : slot
                                      ),
                                    }
                                  : ev
                              )
                            )
                          }
                          placeholder="09:00 – 11:00 WIB"
                          className="input-editorial flex-1"
                        />
                        {canEdit && item.times.length > 1 && (
                          <button
                            type="button"
                            aria-label="Hapus sesi"
                            onClick={() =>
                              updateEventsItems(
                                eventsSection.props.items.map((ev, i) =>
                                  i === idx
                                    ? { ...ev, times: ev.times.filter((_, si) => si !== tIdx) }
                                    : ev
                                )
                              )
                            }
                            className="p-2 text-[var(--text-tertiary)] hover:text-red-700"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {storySection && storySection.type === "story" && (
        <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow text-[var(--accent)]">Linimasa Kisah Kami</p>
            {canEdit && storySection.props.items.length < 12 && (
              <button
                type="button"
                onClick={() =>
                  updateStoryItems([
                    ...storySection.props.items,
                    {
                      id: `story-${Date.now()}`,
                      title: "",
                      date: "",
                      description: "",
                    },
                  ])
                }
                className="btn-editorial inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-1.5 !px-3.5"
              >
                <Plus size={13} />
                Tambah Momen
              </button>
            )}
          </div>

          <div className="space-y-4">
            {storySection.props.items.map((item, idx) => (
              <div
                key={item.id}
                className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-body text-xs text-[var(--text-tertiary)] tabular-nums">
                    Bagian #{idx + 1}
                  </span>
                  {canEdit && storySection.props.items.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateStoryItems(storySection.props.items.filter((_, i) => i !== idx))
                      }
                      className="inline-flex items-center gap-1 font-body text-xs text-[var(--text-tertiary)] hover:text-red-700"
                    >
                      <Trash2 size={13} />
                      Hapus
                    </button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="eyebrow block mb-1">Judul</label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={item.title}
                      onChange={(e) =>
                        updateStoryItems(
                          storySection.props.items.map((st, i) =>
                            i === idx ? { ...st, title: e.target.value } : st
                          )
                        )
                      }
                      className="input-editorial"
                    />
                  </div>
                  <div>
                    <label className="eyebrow block mb-1">Tahun / Tanggal</label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={item.date}
                      onChange={(e) =>
                        updateStoryItems(
                          storySection.props.items.map((st, i) =>
                            i === idx ? { ...st, date: e.target.value } : st
                          )
                        )
                      }
                      className="input-editorial"
                    />
                  </div>
                </div>
                <div>
                  <label className="eyebrow block mb-1">Cerita Singkat</label>
                  <textarea
                    rows={2}
                    disabled={!canEdit}
                    value={item.description}
                    onChange={(e) =>
                      updateStoryItems(
                        storySection.props.items.map((st, i) =>
                          i === idx ? { ...st, description: e.target.value } : st
                        )
                      )
                    }
                    className="input-editorial resize-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {gallerySection && gallerySection.type === "gallery" && (
        <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow text-[var(--accent)]">Galeri Foto Undangan</p>
            {canEdit && gallerySection.props.items.length < 24 && (
              <button
                type="button"
                onClick={() =>
                  updateGalleryItems([
                    ...gallerySection.props.items,
                    {
                      id: `gal-${Date.now()}`,
                      src: "",
                      alt: "",
                      aspect: "square",
                    },
                  ])
                }
                className="btn-editorial inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-1.5 !px-3.5"
              >
                <Plus size={13} />
                Tambah Foto Galeri
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {gallerySection.props.items.map((item, idx) => (
              <div
                key={String(item.id)}
                className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 flex gap-3.5 items-start"
              >
                <div className="w-20 h-20 bg-[var(--bg-secondary)] shrink-0 overflow-hidden flex items-center justify-center">
                  {item.src.trim() ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.src}
                      alt={item.alt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-body text-[10px] text-[var(--text-tertiary)] text-center px-1">
                      Kosong
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-xs text-[var(--text-tertiary)] tabular-nums">
                      Foto #{idx + 1}
                    </span>
                    {canEdit && gallerySection.props.items.length > 0 && (
                      <button
                        type="button"
                        aria-label="Hapus foto galeri"
                        onClick={() =>
                          updateGalleryItems(gallerySection.props.items.filter((_, i) => i !== idx))
                        }
                        className="text-[var(--text-tertiary)] hover:text-red-700"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={item.alt}
                    onChange={(e) =>
                      updateGalleryItems(
                        gallerySection.props.items.map((g, i) =>
                          i === idx ? { ...g, alt: e.target.value } : g
                        )
                      )
                    }
                    placeholder="Keterangan alt"
                    className="input-editorial !text-base sm:!text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      disabled={!canEdit}
                      value={item.aspect}
                      onChange={(e) =>
                        updateGalleryItems(
                          gallerySection.props.items.map((g, i) =>
                            i === idx
                              ? { ...g, aspect: e.target.value as "tall" | "square" | "wide" }
                              : g
                          )
                        )
                      }
                      className="border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 font-body text-xs"
                    >
                      <option value="square">Kotak</option>
                      <option value="tall">Potret</option>
                      <option value="wide">Lanskap</option>
                    </select>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenMediaPicker(item.src, (newUrl) =>
                            updateGalleryItems(
                              gallerySection.props.items.map((g, i) =>
                                i === idx ? { ...g, src: newUrl } : g
                              )
                            )
                          )
                        }
                        className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 border border-[var(--border)] px-2.5 py-1 font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                      >
                        <ImagePlus size={12} />
                        Ganti Foto
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {giftSection && giftSection.type === "digital_gift" && (
        <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow text-[var(--accent)]">Rekening & Tanda Kasih</p>
            {canEdit && giftSection.props.methods.length < 16 && (
              <button
                type="button"
                onClick={() =>
                  updateGiftProps({
                    methods: [
                      ...giftSection.props.methods,
                      {
                        id: `gift-${Date.now()}`,
                        owner: "bride",
                        type: "bank",
                        label: "",
                        accountNumber: "",
                        accountHolder: "",
                      },
                    ],
                  })
                }
                className="btn-editorial inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 !w-auto !py-1.5 !px-3.5"
              >
                <Plus size={13} />
                Tambah Rekening
              </button>
            )}
          </div>

          <div>
            <label className="eyebrow block mb-1">Pesan Pengantar Tanda Kasih</label>
            <textarea
              rows={2}
              disabled={!canEdit}
              value={giftSection.props.note}
              onChange={(e) => updateGiftProps({ note: e.target.value })}
              className="input-editorial resize-none"
            />
          </div>

          <div className="space-y-3">
            {giftSection.props.methods.map((m, idx) => (
              <div
                key={m.id}
                className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 grid gap-3 sm:grid-cols-4 items-end"
              >
                <div>
                  <label className="eyebrow block mb-1">Bank / E-Wallet</label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={m.label}
                    onChange={(e) =>
                      updateGiftProps({
                        methods: giftSection.props.methods.map((it, i) =>
                          i === idx ? { ...it, label: e.target.value } : it
                        ),
                      })
                    }
                    className="input-editorial"
                  />
                </div>
                <div>
                  <label className="eyebrow block mb-1">Nomor Rekening</label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={m.accountNumber}
                    onChange={(e) =>
                      updateGiftProps({
                        methods: giftSection.props.methods.map((it, i) =>
                          i === idx ? { ...it, accountNumber: e.target.value } : it
                        ),
                      })
                    }
                    className="input-editorial tabular-nums"
                  />
                </div>
                <div>
                  <label className="eyebrow block mb-1">Atas Nama</label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={m.accountHolder}
                    onChange={(e) =>
                      updateGiftProps({
                        methods: giftSection.props.methods.map((it, i) =>
                          i === idx ? { ...it, accountHolder: e.target.value } : it
                        ),
                      })
                    }
                    className="input-editorial"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <select
                    disabled={!canEdit}
                    value={m.owner}
                    onChange={(e) =>
                      updateGiftProps({
                        methods: giftSection.props.methods.map((it, i) =>
                          i === idx ? { ...it, owner: e.target.value as "bride" | "groom" } : it
                        ),
                      })
                    }
                    className="border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-2 font-body text-xs flex-1"
                  >
                    <option value="bride">Mempelai Wanita</option>
                    <option value="groom">Mempelai Pria</option>
                  </select>
                  {canEdit && (
                    <button
                      type="button"
                      aria-label="Hapus rekening"
                      onClick={() =>
                        updateGiftProps({
                          methods: giftSection.props.methods.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 text-[var(--text-tertiary)] hover:text-red-700"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

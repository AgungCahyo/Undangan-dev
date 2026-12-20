"use client";

import { Copy, Check, Trash2, Loader2, Pencil, MessageCircle, RotateCcw, Star } from "lucide-react";
import { formatDate } from "../shared/formatDate";
import { GUEST_SIDE_LABELS, UNSET_SIDE_LABEL, toGuestSide, type GuestSide } from "@/src/lib/guest-side";
import { GUEST_CATEGORY_LABELS, toGuestCategory, type GuestCategory } from "@/src/lib/guest-category";
import { normalizeIdPhone } from "@/src/lib/phone";
import type { GeneratedLink, GuestLinkRecord, WaGuestRow } from "@/src/types/guest";
import { WaKey } from "./guest-grouping";
import { Badge } from "./Badge";

type Facets = {
  side: GuestSide | null;
  category: GuestCategory;
  wa: WaKey;
  opened: boolean;
};

interface GuestRowProps {
  item: GeneratedLink;
  viewStats: Record<string, GuestLinkRecord>;
  waBySlug: Map<string, WaGuestRow>;
  expandedSlug: string | null;
  savingSlug: string | null;
  confirmDeleteSlug: string | null;
  deletingSlug: string | null;
  edits: Record<string, { phone?: string; msg?: string }>;
  draft: {
    relation: string;
    personal_note: string;
    is_featured: boolean;
    category: GuestCategory;
    side: GuestSide | null;
  };
  setExpandedSlug: (slug: string | null) => void;
  setConfirmDeleteSlug: (slug: string | null) => void;
  setDraft: React.Dispatch<React.SetStateAction<{
    relation: string;
    personal_note: string;
    is_featured: boolean;
    category: GuestCategory;
    side: GuestSide | null;
  }>>;
  setEdits: React.Dispatch<React.SetStateAction<Record<string, { phone?: string; msg?: string }>>>;
  handleCopySingle: (id: string, url: string) => void;
  handleSavePersonalize: (slug: string) => Promise<void>;
  handleDelete: (item: GeneratedLink) => Promise<void>;
  toggleSelected: (slug: string) => void;
  selected: Set<string>;
  savePhone: (slug: string) => Promise<void>;
  saveMessage: (slug: string, value?: string) => Promise<void>;
  mark: (slug: string, action: "mark-sent" | "reset") => Promise<void>;
  openWhatsApp: (item: GeneratedLink) => void;
  copiedId: string | null;
  facetsOf: (item: GeneratedLink) => Facets;
}

export function GuestRow({
  item,
  viewStats,
  waBySlug,
  expandedSlug,
  savingSlug,
  confirmDeleteSlug,
  deletingSlug,
  edits,
  draft,
  setExpandedSlug,
  setConfirmDeleteSlug,
  setDraft,
  setEdits,
  handleCopySingle,
  handleSavePersonalize,
  handleDelete,
  toggleSelected,
  selected,
  savePhone,
  saveMessage,
  mark,
  openWhatsApp,
  copiedId,
  facetsOf,
}: GuestRowProps) {
  const link = viewStats[item.slug];
  const wa = waBySlug.get(item.slug);
  const f = facetsOf(item);
  const isExpanded = expandedSlug === item.slug;
  const isSaving = savingSlug === item.slug;
  const isConfirming = confirmDeleteSlug === item.slug;
  const isDeleting = deletingSlug === item.slug;
  const phoneDraft = edits[item.slug]?.phone ?? wa?.phone ?? "";
  const msgDraft = edits[item.slug]?.msg;

  const meta = [
    f.side ? GUEST_SIDE_LABELS[f.side] : null,
    link ? GUEST_CATEGORY_LABELS[f.category] : null,
    link?.relation || null,
    wa?.phone || null,
  ].filter(Boolean);

  return (
    <div key={item.id}>
      <div className="px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <input
            type="checkbox"
            aria-label={`Pilih ${item.name}`}
            checked={selected.has(item.slug)}
            disabled={wa?.status === "sending"}
            onChange={() => toggleSelected(item.slug)}
            className="mt-2 w-4 h-4 accent-[var(--accent)] shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg leading-tight text-[var(--text-primary)] flex items-center gap-1.5">
              {link?.is_featured && (
                <Star size={13} className="text-[var(--accent)] shrink-0" fill="currentColor" />
              )}
              <span className="truncate" title={item.url}>
                {item.name}
              </span>
            </p>
            {meta.length > 0 && (
              <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5 truncate">
                {meta.join(" · ")}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              {f.wa === "sent" ? (
                <Badge tone="ok">WA terkirim</Badge>
              ) : f.wa === "failed" ? (
                <Badge tone="bad">WA gagal</Badge>
              ) : f.wa === "sending" ? (
                <Badge tone="warn">Mengirim…</Badge>
              ) : f.wa === "pending" ? (
                <Badge tone="muted">WA belum dikirim</Badge>
              ) : (
                <Badge tone="muted">Tanpa nomor</Badge>
              )}
              {f.opened ? (
                <Badge tone="accent">
                  Dibuka{link && link.view_count > 1 ? ` ${link.view_count}x` : ""}
                  {link?.last_viewed_at ? ` · ${formatDate(link.last_viewed_at)}` : ""}
                </Badge>
              ) : (
                <Badge tone="muted">Belum dibuka</Badge>
              )}
            </div>
            {f.wa === "failed" && wa?.error && (
              <p className="font-body text-xs text-red-700 mt-1.5">{wa.error}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 pl-7 lg:pl-0">
          <button
            type="button"
            onClick={() => handleCopySingle(item.id, item.url)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-body border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors disabled:opacity-50"
            title="Salin link undangan"
          >
            {copiedId === item.id ? <Check size={14} /> : <Copy size={14} />}
            {copiedId === item.id ? "Tersalin" : "Salin"}
          </button>
          <button
            type="button"
            onClick={() => openWhatsApp(item)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-body border border-[var(--accent)] text-[var(--accent)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors disabled:opacity-50"
            title="Buka WhatsApp dengan pesan terisi"
          >
            <MessageCircle size={14} />
            WA
          </button>
          <button
            type="button"
            onClick={() => handleTogglePersonalize()}
            className={`p-2 text-[var(--text-tertiary)] border border-[var(--border)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors disabled:opacity-50 ${
              isExpanded ? "!text-[var(--accent)] !border-[var(--accent)]" : ""
            }`}
            title="Edit tamu"
            aria-label="Edit tamu"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => {
              setExpandedSlug(null);
              setConfirmDeleteSlug(isConfirming ? null : item.slug);
            }}
            disabled={isDeleting}
            className="p-2 text-[var(--text-tertiary)] border border-[var(--border)] hover:!text-red-700 hover:!border-red-600/40 transition-colors disabled:opacity-50"
            title="Hapus tamu"
            aria-label="Hapus tamu"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-[var(--border-subtle)] px-4 py-5 space-y-5 bg-[var(--bg-secondary)]">
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <label className="eyebrow block mb-1">Nomor WhatsApp</label>
              <input
                type="tel"
                inputMode="tel"
                value={phoneDraft}
                placeholder="08xxxxxxxxxx"
                onChange={(e) =>
                  setEdits((st) => ({ ...st, [item.slug]: { ...st[item.slug], phone: e.target.value } }))
                }
                onBlur={() => savePhone(item.slug)}
                className="input-editorial !py-2"
              />
              {phoneDraft && !normalizeIdPhone(phoneDraft) && (
                <span className="font-body text-xs text-red-700">Nomor tidak valid</span>
              )}
            </div>
            <div>
              <label className="eyebrow block mb-1">Relasi</label>
              <input
                type="text"
                value={draft.relation}
                onChange={(e) => setDraft((d) => ({ ...d, relation: e.target.value }))}
                placeholder='mis. "Sahabat SMA"'
                className="input-editorial !py-2"
              />
            </div>
            <div>
              <label className="eyebrow block mb-1">Pihak</label>
              <select
                value={draft.side ?? ""}
                onChange={(e) => setDraft((d) => ({ ...d, side: toGuestSide(e.target.value) }))}
                className="input-editorial !py-2"
              >
                <option value="">{UNSET_SIDE_LABEL}</option>
                {(["groom", "bride"] as GuestSide[]).map((s) => (
                  <option key={s} value={s}>
                    {GUEST_SIDE_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="eyebrow block mb-1">Kategori (acara yang terlihat)</label>
              <select
                value={draft.category}
                onChange={(e) => setDraft((d) => ({ ...d, category: toGuestCategory(e.target.value) }))}
                className="input-editorial !py-2"
              >
                {(["kudus", "wonogiri"] as GuestCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {GUEST_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="eyebrow block mb-1">Pesan personal (tampil di halaman undangan)</label>
            <textarea
              value={draft.personal_note}
              onChange={(e) => setDraft((d) => ({ ...d, personal_note: e.target.value }))}
              rows={2}
              placeholder="Pesan singkat khusus untuk tamu ini."
              className="input-editorial resize-none !py-2"
            />
          </div>

          <label className="flex items-center gap-2 text-sm font-body text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.is_featured}
              onChange={(e) => setDraft((d) => ({ ...d, is_featured: e.target.checked }))}
              className="w-4 h-4 accent-[var(--accent)]"
            />
            Tamu istimewa
          </label>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleSavePersonalize(item.slug)}
              disabled={isSaving}
              className="btn-editorial-filled !w-auto !px-8 !py-3"
            >
              {isSaving ? "Menyimpan..." : "Simpan"}
            </button>
            <button type="button" onClick={() => setExpandedSlug(null)} className="btn-editorial !text-[var(--text-tertiary)] !border-transparent">
              Batal
            </button>
          </div>

          {wa && (
            <details className="border-t border-[var(--border)] pt-4">
              <summary className="cursor-pointer eyebrow">Pesan WhatsApp & status kirim</summary>
              <p className="font-body text-xs text-[var(--text-tertiary)] mt-3">
                Placeholder: {"{nama} {link} {acara} {catatan} {pengantin}"}
              </p>
              <textarea
                value={msgDraft ?? (wa.wa_message || wa.message)}
                onChange={(e) =>
                  setEdits((st) => ({ ...st, [item.slug]: { ...st[item.slug], msg: e.target.value } }))
                }
                rows={9}
                className="w-full mt-2 p-3 bg-[var(--bg-primary)] border border-[var(--border)] font-mono text-[13px] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
              <div className="flex flex-wrap items-center gap-5 mt-3">
                <button
                  type="button"
                  className="btn-editorial"
                  disabled={msgDraft === undefined}
                  onClick={() => saveMessage(item.slug)}
                >
                  Simpan pesan
                </button>
                <button
                  type="button"
                  className="btn-editorial"
                  onClick={() => {
                    void navigator.clipboard.writeText(msgDraft ?? (wa.wa_message || wa.message));
                  }}
                >
                  Salin pesan
                </button>
                {(wa.wa_message || msgDraft !== undefined) && (
                  <button
                    type="button"
                    className="btn-editorial"
                    onClick={async () => {
                      try {
                        await saveMessage(item.slug, "");
                      } catch {
                        /* notice already set in saveMessage */
                      }
                    }}
                  >
                    Pesan standar
                  </button>
                )}
                {wa.phone &&
                  (wa.status !== "sent" && wa.status !== "sending" ? (
                    <button type="button" className="btn-editorial" onClick={() => mark(item.slug, "mark-sent")}>
                      Tandai terkirim
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-editorial inline-flex items-center gap-1.5"
                      onClick={() => mark(item.slug, "reset")}
                    >
                      <RotateCcw size={12} /> Reset status
                    </button>
                  ))}
              </div>
            </details>
          )}
        </div>
      )}

      {isConfirming && (
        <div className="border-t border-red-600/20 bg-red-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="font-body text-sm leading-snug text-red-800">
            Hapus <strong className="font-semibold">{item.name}</strong>? Statistik dan personalisasinya ikut
            terhapus.
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleDelete(item)}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-body bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-60"
            >
              {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              {isDeleting ? "Menghapus..." : "Ya, hapus"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteSlug(null)}
              disabled={isDeleting}
              className="text-xs font-body text-red-800/70 hover:text-red-900 transition-colors disabled:opacity-50"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );

  function handleTogglePersonalize() {
    setConfirmDeleteSlug(null);
    if (expandedSlug === item.slug) {
      setExpandedSlug(null);
      return;
    }
    const existing = viewStats[item.slug];
    setDraft({
      relation: existing?.relation ?? "",
      personal_note: existing?.personal_note ?? "",
      is_featured: existing?.is_featured ?? false,
      category: toGuestCategory(existing?.category),
      side: toGuestSide(existing?.side),
    });
    setExpandedSlug(item.slug);
  }
}
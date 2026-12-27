"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Lock, Upload } from "lucide-react";
import { BRAND_NAME } from "@/src/config/brand";
import { useToast } from "@/src/components/ui/Toast";

export interface AssistedEditorEventField {
  id: string;
  title: string;
  dateISO: string;
  timeText: string;
  venue: string;
  address: string;
}

export interface AssistedEditorFields {
  brideFullName: string;
  brideShortName: string;
  brideParents: string[];
  groomFullName: string;
  groomShortName: string;
  groomParents: string[];
  weddingDate: string;
  openingQuote: string;
  closingMessage: string;
  events: AssistedEditorEventField[];
}

export interface AssistedEditorBranding {
  displayName: string;
  logoUrl?: string;
  accentColor?: string;
  hidePlatformBadge: boolean;
  tenantType: "personal" | "reseller" | "whitelabel";
}

export interface AssistedEditorGalleryItem {
  id: string;
  src: string;
  alt: string;
}

export interface AssistedEditorMediaState {
  coverUrl: string;
  bridePhotoUrl: string;
  groomPhotoUrl: string;
  hasGallery: boolean;
  galleryCount: number;
  galleryItems?: AssistedEditorGalleryItem[];
}

interface CustomerAssistedEditorClientProps {
  token: string;
  title: string;
  expiresAt: string;
  branding?: AssistedEditorBranding | null;
  designLabel?: string;
  designPreviewImage?: string;
  allowMedia?: boolean;
  initialMedia?: AssistedEditorMediaState;
  initialFields: AssistedEditorFields;
}

const MAX_ASSISTED_GALLERY_COUNT = 12;

function formatExpiry(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function normalizeFields(raw: AssistedEditorFields): AssistedEditorFields {
  return {
    ...raw,
    brideParents: [raw.brideParents[0] ?? "", raw.brideParents[1] ?? ""],
    groomParents: [raw.groomParents[0] ?? "", raw.groomParents[1] ?? ""],
  };
}

/**
 * Restricted Customer-Assisted draft content form (Model 2).
 * Saves couple, parents, event details, and editorial texts to the bound invitation draft.
 * Intentionally excludes publish controls, billing, guest lists, and dashboard navigation.
 */
export function CustomerAssistedEditorClient({
  token,
  title,
  expiresAt,
  branding,
  designLabel,
  designPreviewImage,
  allowMedia = false,
  initialMedia,
  initialFields,
}: CustomerAssistedEditorClientProps) {
  const toast = useToast();
  const [fields, setFields] = useState<AssistedEditorFields>(() => normalizeFields(initialFields));
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string>(() =>
    JSON.stringify(normalizeFields(initialFields))
  );
  const [media, setMedia] = useState<AssistedEditorMediaState>(
    initialMedia ?? {
      coverUrl: "",
      bridePhotoUrl: "",
      groomPhotoUrl: "",
      hasGallery: false,
      galleryCount: 0,
      galleryItems: [],
    }
  );
  const [uploadingSlot, setUploadingSlot] = useState<"cover" | "bride" | "groom" | "gallery" | null>(
    null
  );
  const [mediaNotice, setMediaNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const isDirty = JSON.stringify(fields) !== lastSavedSnapshot;
  const partnerName = branding?.displayName?.trim() || "";
  const partnerLabel = partnerName || "tim undangan Anda";
  const accentColor = branding?.accentColor ?? "var(--accent)";
  const hidePlatformCredit =
    branding?.tenantType === "whitelabel" && branding.hidePlatformBadge;
  const galleryItems = media.galleryItems ?? [];

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function updateEventField(index: number, patch: Partial<AssistedEditorEventField>) {
    setFields((prev) => ({
      ...prev,
      events: prev.events.map((ev, idx) => (idx === index ? { ...ev, ...patch } : ev)),
    }));
  }

  async function handlePhotoUpload(
    slot: "cover" | "bride" | "groom" | "gallery",
    file: File | null
  ) {
    if (!file) return;
    setMediaNotice(null);
    if (file.size > 5 * 1024 * 1024) {
      setMediaNotice({ tone: "error", text: "Ukuran foto maksimal 5 MB." });
      return;
    }

    setUploadingSlot(slot);
    try {
      const formData = new FormData();
      formData.append("slot", slot);
      formData.append("file", file);
      const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/media`, {
        method: "POST",
        body: formData,
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; publicUrl?: string };
      if (!res.ok || !json.publicUrl) {
        setMediaNotice({ tone: "error", text: json.error ?? "Gagal mengunggah foto." });
        return;
      }
      const nextUrl = json.publicUrl;
      setMedia((prev) => ({
        ...prev,
        ...(slot === "cover" ? { coverUrl: nextUrl } : {}),
        ...(slot === "bride" ? { bridePhotoUrl: nextUrl } : {}),
        ...(slot === "groom" ? { groomPhotoUrl: nextUrl } : {}),
        ...(slot === "gallery"
          ? {
              galleryCount: prev.galleryCount + 1,
              galleryItems: [
                ...(prev.galleryItems ?? []),
                {
                  id: `uploaded-${Date.now()}`,
                  src: nextUrl,
                  alt: "Foto galeri undangan",
                },
              ],
            }
          : {}),
      }));
      const msg =
        slot === "gallery"
          ? "Foto berhasil ditambahkan ke galeri undangan."
          : "Foto berhasil diperbarui pada undangan.";
      setMediaNotice({ tone: "ok", text: msg });
      toast.success(msg);
    } catch {
      setMediaNotice({ tone: "error", text: "Koneksi terputus saat mengunggah foto." });
    } finally {
      setUploadingSlot(null);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedAt(null);
    setSaving(true);

    try {
      const brideParents = fields.brideParents.map((s) => s.trim()).filter(Boolean);
      const groomParents = fields.groomParents.map((s) => s.trim()).filter(Boolean);
      const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brideFullName: fields.brideFullName.trim() || undefined,
          brideShortName: fields.brideShortName.trim() || undefined,
          brideParents: brideParents.length > 0 ? brideParents : undefined,
          groomFullName: fields.groomFullName.trim() || undefined,
          groomShortName: fields.groomShortName.trim() || undefined,
          groomParents: groomParents.length > 0 ? groomParents : undefined,
          weddingDate: /^\d{4}-\d{2}-\d{2}$/.test(fields.weddingDate)
            ? fields.weddingDate
            : undefined,
          openingQuote: fields.openingQuote.trim() || undefined,
          closingMessage: fields.closingMessage.trim() || undefined,
          events:
            fields.events.length > 0
              ? fields.events.map((ev) => ({
                  id: ev.id,
                  title: ev.title.trim() || undefined,
                  dateISO: /^\d{4}-\d{2}-\d{2}$/.test(ev.dateISO) ? ev.dateISO : undefined,
                  timeText: ev.timeText.trim() || undefined,
                  venue: ev.venue.trim(),
                  address: ev.address.trim(),
                }))
              : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; updatedAt?: string };
      if (!res.ok) {
        setError(json.error ?? "Gagal menyimpan perubahan data undangan.");
        return;
      }
      setLastSavedSnapshot(JSON.stringify(fields));
      setSavedAt(json.updatedAt ?? new Date().toISOString());
      toast.success("Data undangan berhasil disimpan.");
    } catch {
      setError("Koneksi terputus saat menyimpan. Silakan coba kembali.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="min-h-screen bg-[var(--bg-primary)] py-8 sm:py-12 px-4 sm:px-6 flex flex-col"
      style={partnerName ? { borderTop: `3px solid ${accentColor}` } : undefined}
    >
      <div className="max-w-3xl w-full mx-auto space-y-6 flex-1">
        <header className="border-b border-[var(--border)] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-3 min-w-0">
            {partnerName ? (
              <div className="flex items-center gap-2.5">
                {branding?.logoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={branding.logoUrl}
                    alt={`Logo ${partnerName}`}
                    referrerPolicy="no-referrer"
                    className="h-7 w-auto max-w-[120px] object-contain"
                  />
                ) : null}
                <span className="font-display text-xl font-light text-[var(--text-primary)]">
                  {partnerName}
                </span>
              </div>
            ) : null}
            <div
              className="inline-flex items-center gap-2 font-body text-xs tracking-[0.12em]"
              style={{ color: accentColor }}
            >
              <Lock size={13} aria-hidden="true" />
              <span>Formulir Data Undangan</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
              {title}
            </h1>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed max-w-[58ch]">
              Lengkapi cerita dan detail acara pernikahan Anda di bawah ini. Data akan ditinjau oleh{" "}
              {partnerLabel} sebelum undangan ditayangkan. Tautan berlaku hingga{" "}
              <strong className="font-medium text-[var(--text-primary)]">
                {formatExpiry(expiresAt)}
              </strong>
              .
            </p>
          </div>

          {designPreviewImage ? (
            <div className="shrink-0 flex sm:flex-col items-center sm:items-end gap-3">
              <div className="w-20 sm:w-24 aspect-[3/4] overflow-hidden border border-[var(--border)] bg-[var(--bg-secondary)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={designPreviewImage}
                  alt={designLabel ? `Desain ${designLabel}` : "Desain undangan pilihan"}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              {designLabel ? (
                <div className="sm:text-right">
                  <p className="font-body text-[11px] text-[var(--text-tertiary)]">
                    Desain Pilihan
                  </p>
                  <p className="font-display text-base text-[var(--text-primary)] leading-tight">
                    {designLabel}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </header>

        <form
          onSubmit={handleSubmit}
          className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-8 space-y-8"
        >
          {error ? (
            <div
              role="alert"
              className="border border-[var(--status-error-border)] bg-[var(--status-error-bg)] px-4 py-3 font-body text-sm text-[var(--status-error)]"
            >
              {error}
            </div>
          ) : null}

          {savedAt && !isDirty ? (
            <div
              role="status"
              className="border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-3 font-body text-sm text-[var(--status-success)] flex items-start gap-2.5"
            >
              <Check size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Data undangan berhasil disimpan. Anda dapat menutup halaman ini atau memperbaruinya
                kembali selama tautan masih aktif.
              </span>
            </div>
          ) : null}

          <fieldset className="space-y-4">
            <legend className="font-display text-xl font-light text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2 w-full">
              Data Mempelai Wanita
            </legend>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="edit-bride-full"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="edit-bride-full"
                  type="text"
                  maxLength={80}
                  value={fields.brideFullName}
                  onChange={(e) => setFields((p) => ({ ...p, brideFullName: e.target.value }))}
                  className="input-box min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-bride-short"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Panggilan
                </label>
                <input
                  id="edit-bride-short"
                  type="text"
                  maxLength={40}
                  value={fields.brideShortName}
                  onChange={(e) => setFields((p) => ({ ...p, brideShortName: e.target.value }))}
                  className="input-box min-h-[44px]"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-bride-father"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Ayah (Opsional)
                </label>
                <input
                  id="edit-bride-father"
                  type="text"
                  maxLength={120}
                  value={fields.brideParents[0] ?? ""}
                  onChange={(e) =>
                    setFields((p) => ({
                      ...p,
                      brideParents: [e.target.value, p.brideParents[1] ?? ""],
                    }))
                  }
                  placeholder="Bapak ..."
                  className="input-box min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-bride-mother"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Ibu (Opsional)
                </label>
                <input
                  id="edit-bride-mother"
                  type="text"
                  maxLength={120}
                  value={fields.brideParents[1] ?? ""}
                  onChange={(e) =>
                    setFields((p) => ({
                      ...p,
                      brideParents: [p.brideParents[0] ?? "", e.target.value],
                    }))
                  }
                  placeholder="Ibu ..."
                  className="input-box min-h-[44px]"
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-xl font-light text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2 w-full">
              Data Mempelai Pria
            </legend>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="edit-groom-full"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Lengkap
                </label>
                <input
                  id="edit-groom-full"
                  type="text"
                  maxLength={80}
                  value={fields.groomFullName}
                  onChange={(e) => setFields((p) => ({ ...p, groomFullName: e.target.value }))}
                  className="input-box min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-groom-short"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Panggilan
                </label>
                <input
                  id="edit-groom-short"
                  type="text"
                  maxLength={40}
                  value={fields.groomShortName}
                  onChange={(e) => setFields((p) => ({ ...p, groomShortName: e.target.value }))}
                  className="input-box min-h-[44px]"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-groom-father"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Ayah (Opsional)
                </label>
                <input
                  id="edit-groom-father"
                  type="text"
                  maxLength={120}
                  value={fields.groomParents[0] ?? ""}
                  onChange={(e) =>
                    setFields((p) => ({
                      ...p,
                      groomParents: [e.target.value, p.groomParents[1] ?? ""],
                    }))
                  }
                  placeholder="Bapak ..."
                  className="input-box min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-groom-mother"
                  className="block font-body text-xs text-[var(--text-secondary)]"
                >
                  Nama Ibu (Opsional)
                </label>
                <input
                  id="edit-groom-mother"
                  type="text"
                  maxLength={120}
                  value={fields.groomParents[1] ?? ""}
                  onChange={(e) =>
                    setFields((p) => ({
                      ...p,
                      groomParents: [p.groomParents[0] ?? "", e.target.value],
                    }))
                  }
                  placeholder="Ibu ..."
                  className="input-box min-h-[44px]"
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-xl font-light text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2 w-full">
              Jadwal &amp; Lokasi Acara
            </legend>
            <div className="space-y-1.5">
              <label
                htmlFor="edit-wedding-date"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Tanggal Pernikahan Utama
              </label>
              <input
                id="edit-wedding-date"
                type="date"
                value={fields.weddingDate}
                onChange={(e) => setFields((p) => ({ ...p, weddingDate: e.target.value }))}
                className="input-box sm:w-64 min-h-[44px]"
              />
            </div>

            {fields.events.length > 0 ? (
              <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                {fields.events.map((ev, idx) => (
                  <div key={ev.id} className="py-5 space-y-3 first:pt-4 last:pb-1">
                    <div className="grid sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-ev-title-${ev.id}`}
                          className="block font-body text-xs text-[var(--text-secondary)]"
                        >
                          Nama Acara
                        </label>
                        <input
                          id={`edit-ev-title-${ev.id}`}
                          type="text"
                          maxLength={120}
                          value={ev.title}
                          onChange={(e) => updateEventField(idx, { title: e.target.value })}
                          className="input-box min-h-[44px]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-ev-date-${ev.id}`}
                          className="block font-body text-xs text-[var(--text-secondary)]"
                        >
                          Tanggal
                        </label>
                        <input
                          id={`edit-ev-date-${ev.id}`}
                          type="date"
                          value={ev.dateISO}
                          onChange={(e) => updateEventField(idx, { dateISO: e.target.value })}
                          className="input-box min-h-[44px]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-ev-time-${ev.id}`}
                          className="block font-body text-xs text-[var(--text-secondary)]"
                        >
                          Waktu (contoh: 08.00 - 10.00 WIB)
                        </label>
                        <input
                          id={`edit-ev-time-${ev.id}`}
                          type="text"
                          maxLength={60}
                          value={ev.timeText}
                          onChange={(e) => updateEventField(idx, { timeText: e.target.value })}
                          className="input-box min-h-[44px]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-ev-venue-${ev.id}`}
                          className="block font-body text-xs text-[var(--text-secondary)]"
                        >
                          Nama Tempat / Gedung
                        </label>
                        <input
                          id={`edit-ev-venue-${ev.id}`}
                          type="text"
                          maxLength={160}
                          value={ev.venue}
                          onChange={(e) => updateEventField(idx, { venue: e.target.value })}
                          className="input-box min-h-[44px]"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-ev-address-${ev.id}`}
                        className="block font-body text-xs text-[var(--text-secondary)]"
                      >
                        Alamat Lengkap
                      </label>
                      <textarea
                        id={`edit-ev-address-${ev.id}`}
                        rows={2}
                        maxLength={400}
                        value={ev.address}
                        onChange={(e) => updateEventField(idx, { address: e.target.value })}
                        className="input-box py-2.5"
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-xl font-light text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2 w-full">
              Pesan &amp; Kutipan
            </legend>
            <div className="space-y-1.5">
              <label
                htmlFor="edit-quote"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Kutipan Pembuka (Opsional)
              </label>
              <textarea
                id="edit-quote"
                rows={3}
                maxLength={500}
                value={fields.openingQuote}
                onChange={(e) => setFields((p) => ({ ...p, openingQuote: e.target.value }))}
                className="input-box py-2.5"
              />
              <p className="font-body text-xs text-[var(--text-tertiary)] text-right tabular-nums">
                {fields.openingQuote.length} / 500
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-closing"
                className="block font-body text-xs text-[var(--text-secondary)]"
              >
                Pesan Penutup (Opsional)
              </label>
              <textarea
                id="edit-closing"
                rows={3}
                maxLength={400}
                value={fields.closingMessage}
                onChange={(e) => setFields((p) => ({ ...p, closingMessage: e.target.value }))}
                className="input-box py-2.5"
              />
              <p className="font-body text-xs text-[var(--text-tertiary)] text-right tabular-nums">
                {fields.closingMessage.length} / 400
              </p>
            </div>
          </fieldset>

          <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="font-body text-xs text-[var(--text-secondary)]">
                {isDirty
                  ? "Ada perubahan yang belum disimpan."
                  : `Perubahan akan ditinjau oleh ${partnerLabel} sebelum tayang.`}
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-editorial-filled !w-auto !py-3 !px-6 min-h-[48px] whitespace-nowrap disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Data Undangan"}
            </button>
          </div>
        </form>

        {allowMedia ? (
          <section className="border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-8 space-y-6">
            <div className="space-y-1.5 border-b border-[var(--border-subtle)] pb-3">
              <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                Foto Undangan
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Gunakan format JPG, PNG, atau WebP dengan ukuran maksimal 5 MB per foto. Foto akan
                langsung ditinjau oleh {partnerLabel}.
              </p>
            </div>

            {mediaNotice ? (
              <div
                role={mediaNotice.tone === "error" ? "alert" : "status"}
                className={`border px-4 py-3 font-body text-sm ${
                  mediaNotice.tone === "error"
                    ? "border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]"
                    : "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]"
                }`}
              >
                {mediaNotice.text}
              </div>
            ) : null}

            <div className="grid sm:grid-cols-3 gap-4">
              {(
                [
                  { slot: "cover" as const, label: "Foto Sampul", url: media.coverUrl },
                  { slot: "bride" as const, label: "Mempelai Wanita", url: media.bridePhotoUrl },
                  { slot: "groom" as const, label: "Mempelai Pria", url: media.groomPhotoUrl },
                ]
              ).map((item) => (
                <div
                  key={item.slot}
                  className="border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 p-3.5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <p className="font-body text-xs font-medium text-[var(--text-primary)]">
                      {item.label}
                    </p>
                    {item.url ? (
                      <div className="aspect-[4/3] overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-primary)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt={item.label}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[4/3] border border-dashed border-[var(--border)] bg-[var(--bg-primary)] flex items-center justify-center font-body text-xs text-[var(--text-tertiary)]">
                        Belum ada foto
                      </div>
                    )}
                  </div>
                  <label
                    htmlFor={`share-photo-${item.slot}`}
                    className={`min-h-[44px] border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 font-body text-xs text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--text-primary)] transition-colors ${
                      uploadingSlot === item.slot ? "opacity-60 pointer-events-none" : ""
                    }`}
                  >
                    <Upload size={13} aria-hidden="true" />
                    {uploadingSlot === item.slot
                      ? "Mengunggah..."
                      : item.url
                        ? "Ganti Foto"
                        : "Pilih Foto"}
                  </label>
                  <input
                    id={`share-photo-${item.slot}`}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploadingSlot !== null}
                    onChange={(e) => {
                      const chosen = e.target.files?.[0] ?? null;
                      e.target.value = "";
                      void handlePhotoUpload(item.slot, chosen);
                    }}
                  />
                </div>
              ))}
            </div>

            {media.hasGallery ? (
              <div className="pt-5 border-t border-[var(--border-subtle)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="font-body text-sm font-medium text-[var(--text-primary)]">
                      Galeri Foto ({media.galleryCount} / {MAX_ASSISTED_GALLERY_COUNT})
                    </p>
                    <p className="font-body text-xs text-[var(--text-secondary)]">
                      Tautan ini mendukung hingga {MAX_ASSISTED_GALLERY_COUNT} foto galeri. Untuk
                      menghapus atau menyusun ulang foto, hubungi {partnerLabel}.
                    </p>
                  </div>
                  <label
                    htmlFor="share-photo-gallery"
                    className={`min-h-[44px] border border-[var(--border)] bg-[var(--bg-primary)] px-4 py-2 font-body text-xs font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors ${
                      uploadingSlot === "gallery" ||
                      media.galleryCount >= MAX_ASSISTED_GALLERY_COUNT
                        ? "opacity-60 pointer-events-none"
                        : ""
                    }`}
                  >
                    <Upload size={13} aria-hidden="true" />
                    {uploadingSlot === "gallery" ? "Mengunggah..." : "Tambah ke Galeri"}
                  </label>
                  <input
                    id="share-photo-gallery"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={
                      uploadingSlot !== null || media.galleryCount >= MAX_ASSISTED_GALLERY_COUNT
                    }
                    onChange={(e) => {
                      const chosen = e.target.files?.[0] ?? null;
                      e.target.value = "";
                      void handlePhotoUpload("gallery", chosen);
                    }}
                  />
                </div>

                {galleryItems.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                    {galleryItems.map((photo, idx) => (
                      <div
                        key={`${photo.id}-${idx}`}
                        className="aspect-square overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-primary)]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.src}
                          alt={photo.alt || `Foto galeri ${idx + 1}`}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="font-body text-xs text-[var(--text-tertiary)]">
                    Belum ada foto di galeri. Tambahkan foto kenangan favorit Anda di atas.
                  </p>
                )}
              </div>
            ) : null}
          </section>
        ) : null}

        {!hidePlatformCredit ? (
          <footer className="text-center font-body text-xs text-[var(--text-tertiary)] pt-2">
            Didukung oleh {BRAND_NAME}
          </footer>
        ) : null}
      </div>
    </div>
  );
}

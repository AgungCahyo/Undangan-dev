"use client";

import { useState, type FormEvent } from "react";
import { Check, Lock } from "lucide-react";

export interface AssistedEditorFields {
  brideFullName: string;
  brideShortName: string;
  groomFullName: string;
  groomShortName: string;
  weddingDate: string;
  openingQuote: string;
  closingMessage: string;
}

interface CustomerAssistedEditorClientProps {
  token: string;
  title: string;
  expiresAt: string;
  initialFields: AssistedEditorFields;
}

function formatExpiry(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Restricted Customer-Assisted draft content form (Model 2).
 * Only saves basic couple/date/text fields to the bound invitation draft.
 * Intentionally excludes publish controls, billing, guest lists, and dashboard navigation.
 */
export function CustomerAssistedEditorClient({
  token,
  title,
  expiresAt,
  initialFields,
}: CustomerAssistedEditorClientProps) {
  const [fields, setFields] = useState<AssistedEditorFields>(initialFields);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedAt(null);
    setSaving(true);

    try {
      const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brideFullName: fields.brideFullName.trim() || undefined,
          brideShortName: fields.brideShortName.trim() || undefined,
          groomFullName: fields.groomFullName.trim() || undefined,
          groomShortName: fields.groomShortName.trim() || undefined,
          weddingDate: /^\d{4}-\d{2}-\d{2}$/.test(fields.weddingDate)
            ? fields.weddingDate
            : undefined,
          openingQuote: fields.openingQuote.trim() || undefined,
          closingMessage: fields.closingMessage.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; updatedAt?: string };
      if (!res.ok) {
        setError(json.error ?? "Gagal menyimpan perubahan draft.");
        setSaving(false);
        return;
      }
      setSavedAt(json.updatedAt ?? new Date().toISOString());
    } catch {
      setError("Koneksi terputus saat menyimpan. Silakan coba kembali.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <header className="border-b border-[var(--border-subtle)] pb-5 space-y-2">
          <div className="inline-flex items-center gap-2 font-body text-[11px] tracking-[0.16em] uppercase text-[var(--accent)]">
            <Lock size={12} aria-hidden="true" />
            <span>Formulir Isi Data Undangan</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-light text-[var(--text-primary)]">
            {title}
          </h1>
          <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
            Lengkapi data utama undangan Anda di bawah ini. Perubahan tersimpan sebagai draft
            untuk ditinjau penyedia layanan Anda sebelum dipublikasikan. Tautan ini berlaku hingga{" "}
            <strong className="font-medium text-[var(--text-primary)]">
              {formatExpiry(expiresAt)}
            </strong>
            .
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 sm:p-8 space-y-6"
        >
          {error ? (
            <div
              role="alert"
              className="border border-red-300 bg-red-50 px-4 py-3 font-body text-sm text-red-800"
            >
              {error}
            </div>
          ) : null}

          {savedAt ? (
            <div
              role="status"
              className="border border-emerald-300 bg-emerald-50 px-4 py-3 font-body text-sm text-emerald-900 flex items-center gap-2"
            >
              <Check size={16} aria-hidden="true" />
              <span>
                Data draft berhasil disimpan. Anda dapat menutup halaman ini atau memperbaruinya
                kembali selama tautan masih aktif.
              </span>
            </div>
          ) : null}

          <fieldset className="space-y-4">
            <legend className="font-body text-xs uppercase tracking-[0.14em] text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2 w-full">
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
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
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
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-body text-xs uppercase tracking-[0.14em] text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-2 w-full">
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
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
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
                  className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
                />
              </div>
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-wedding-date"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Tanggal Pernikahan Utama
            </label>
            <input
              id="edit-wedding-date"
              type="date"
              value={fields.weddingDate}
              onChange={(e) => setFields((p) => ({ ...p, weddingDate: e.target.value }))}
              className="w-full sm:w-64 border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-quote"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Kutipan Pembuka (Opsional)
            </label>
            <textarea
              id="edit-quote"
              rows={3}
              maxLength={500}
              value={fields.openingQuote}
              onChange={(e) => setFields((p) => ({ ...p, openingQuote: e.target.value }))}
              className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
            <p className="font-body text-[11px] text-[var(--text-tertiary)] text-right">
              {fields.openingQuote.length}/500
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-closing"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Pesan Penutup (Opsional)
            </label>
            <textarea
              id="edit-closing"
              rows={3}
              maxLength={400}
              value={fields.closingMessage}
              onChange={(e) => setFields((p) => ({ ...p, closingMessage: e.target.value }))}
              className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
            <p className="font-body text-[11px] text-[var(--text-tertiary)] text-right">
              {fields.closingMessage.length}/400
            </p>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
            <p className="font-body text-xs text-[var(--text-tertiary)]">
              Hanya memperbarui draft. Publikasi dilakukan oleh penyedia layanan Anda.
            </p>
            <button
              type="submit"
              disabled={saving}
              className="btn-editorial-filled !w-auto !py-2.5 !px-6 whitespace-nowrap disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Data Draft"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

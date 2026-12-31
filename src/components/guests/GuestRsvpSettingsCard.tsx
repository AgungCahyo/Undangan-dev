"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import type { InvitationRsvpSettings } from "@/src/modules/guests/types";
import { getErrorMessage } from "@/src/lib/errors";

interface GuestRsvpSettingsCardProps {
  settings: InvitationRsvpSettings;
  canEdit: boolean;
  schemaSupportsExtended: boolean;
  onSave: (next: Partial<InvitationRsvpSettings>) => Promise<void>;
}

export function GuestRsvpSettingsCard({
  settings,
  canEdit,
  schemaSupportsExtended,
  onSave,
}: GuestRsvpSettingsCardProps) {
  const [isOpen, setIsOpen] = useState(settings.isOpen);
  const [allowChanges, setAllowChanges] = useState(settings.allowChanges);
  const [deadlineDate, setDeadlineDate] = useState(settings.deadlineDate ?? "");
  const [deadlineNote, setDeadlineNote] = useState(settings.deadlineNote);
  const [maxGuests, setMaxGuests] = useState(String(settings.maxGuestsPerResponse));
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  if (!canEdit) return null;

  const isDirty =
    isOpen !== settings.isOpen ||
    allowChanges !== settings.allowChanges ||
    (deadlineDate || null) !== settings.deadlineDate ||
    deadlineNote !== settings.deadlineNote ||
    Number(maxGuests) !== settings.maxGuestsPerResponse;

  const handleSave = async () => {
    if (saving) return;
    const parsedMax = Number(maxGuests);
    if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 20) {
      setFeedback({ kind: "err", text: "Batas tamu per respons harus angka 1–20." });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await onSave({
        isOpen,
        allowChanges,
        deadlineDate: /^\d{4}-\d{2}-\d{2}$/.test(deadlineDate) ? deadlineDate : null,
        deadlineNote: deadlineNote.trim(),
        maxGuestsPerResponse: parsedMax,
      });
      setFeedback({ kind: "ok", text: "Pengaturan RSVP berhasil disimpan dan langsung berlaku." });
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal menyimpan pengaturan RSVP.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ws-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-body text-sm font-semibold text-[var(--text-primary)]">Pengaturan RSVP</p>
          <p className="font-body text-xs text-[var(--text-secondary)] mt-0.5">
            Aturan ini langsung berlaku pada halaman undangan publik tanpa perlu mengubah desain.
          </p>
        </div>
        {!schemaSupportsExtended && (
          <span className="font-body text-xs text-[var(--status-warning)]">
            Pengaturan belum tersedia sementara
          </span>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="inline-flex items-center gap-2.5 min-h-[44px] font-body text-sm text-[var(--text-primary)] cursor-pointer">
          <input
            type="checkbox"
            disabled={!schemaSupportsExtended}
            checked={isOpen}
            onChange={(e) => {
              setIsOpen(e.target.checked);
              setFeedback(null);
            }}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Terima konfirmasi RSVP baru
        </label>

        <label className="inline-flex items-center gap-2.5 min-h-[44px] font-body text-sm text-[var(--text-primary)] cursor-pointer">
          <input
            type="checkbox"
            disabled={!schemaSupportsExtended}
            checked={allowChanges}
            onChange={(e) => {
              setAllowChanges(e.target.checked);
              setFeedback(null);
            }}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Izinkan tamu mengubah jawabannya
        </label>

        <label className="block space-y-1">
          <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Batas Tanggal RSVP (Opsional)</span>
          <input
            type="date"
            disabled={!schemaSupportsExtended}
            value={deadlineDate}
            onChange={(e) => {
              setDeadlineDate(e.target.value);
              setFeedback(null);
            }}
            className="ws-input min-h-[44px] w-full max-w-full min-w-0 !text-base sm:!text-sm"
          />
        </label>

        <label className="block space-y-1">
          <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Maks. Jumlah Tamu per Respons</span>
          <input
            type="number"
            min={1}
            max={20}
            disabled={!schemaSupportsExtended}
            value={maxGuests}
            onChange={(e) => {
              setMaxGuests(e.target.value);
              setFeedback(null);
            }}
            className="ws-input min-h-[44px] tabular-nums !text-base sm:!text-sm"
          />
        </label>

        <label className="sm:col-span-2 block space-y-1">
          <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Catatan Batas Waktu di Formulir</span>
          <input
            type="text"
            maxLength={200}
            disabled={!schemaSupportsExtended}
            value={deadlineNote}
            onChange={(e) => {
              setDeadlineNote(e.target.value);
              setFeedback(null);
            }}
            placeholder="Mis. Mohon konfirmasi kehadiran sebelum 12 Agustus 2026"
            className="ws-input min-h-[44px] !text-base sm:!text-sm"
          />
        </label>
      </div>

      {feedback && (
        <p
          role={feedback.kind === "err" ? "alert" : "status"}
          className={`rounded-xl font-body text-xs border px-3 py-2 ${
            feedback.kind === "err"
              ? "border-[var(--status-error-border)] bg-[var(--status-error-bg)] text-[var(--status-error)]"
              : "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]"
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="flex justify-end pt-2 border-t border-[var(--border-subtle)]">
        <button
          type="button"
          disabled={saving || !isDirty || !schemaSupportsExtended}
          onClick={() => void handleSave()}
          className="ws-btn-primary px-5 min-h-[44px] inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Save size={14} aria-hidden="true" />
          {saving ? "Menyimpan..." : "Simpan Pengaturan RSVP"}
        </button>
      </div>
    </div>
  );
}

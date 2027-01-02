"use client";

import { useState } from "react";
import { Check, Save } from "lucide-react";
import type { GuestShareState, UnifiedGuestRow } from "@/src/modules/guests/types";
import { getErrorMessage } from "@/src/lib/errors";
import { MotionDrawer } from "@/src/components/ui/motion-primitives";

interface GuestDetailDrawerProps {
  guest: UnifiedGuestRow | null;
  canWrite: boolean;
  canShare: boolean;
  canManageAttendance: boolean;
  schemaSupportsExtended: boolean;
  onClose: () => void;
  onSave: (patch: {
    id: string | number;
    slug: string;
    name?: string;
    phone?: string | null;
    category?: string | null;
    side?: "groom" | "bride" | null;
    relation?: string | null;
    personal_note?: string | null;
    companion_allowance?: number | null;
    is_featured?: boolean;
    share_state?: GuestShareState;
    attended?: boolean;
  }) => Promise<void>;
}

export function GuestDetailDrawer({
  guest,
  canWrite,
  canShare,
  canManageAttendance,
  schemaSupportsExtended,
  onClose,
  onSave,
}: GuestDetailDrawerProps) {
  const [name, setName] = useState(guest?.name ?? "");
  const [phone, setPhone] = useState(guest?.phone ?? "");
  const [category, setCategory] = useState(guest?.category ?? "");
  const [side, setSide] = useState<"" | "groom" | "bride">(guest?.side ?? "");
  const [relation, setRelation] = useState(guest?.relation ?? "");
  const [personalNote, setPersonalNote] = useState(guest?.personal_note ?? "");
  const [allowance, setAllowance] = useState(
    guest?.companion_allowance !== null && guest?.companion_allowance !== undefined
      ? String(guest.companion_allowance)
      : ""
  );
  const [isFeatured, setIsFeatured] = useState(Boolean(guest?.is_featured));
  const [shareState, setShareState] = useState<GuestShareState>(guest?.share_state ?? "not_shared");
  const [attended, setAttended] = useState(Boolean(guest?.attended_at));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!guest) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const cleanName = name.replace(/\s+/g, " ").trim();
    if (canWrite && !cleanName) {
      setError("Nama tamu tidak boleh kosong.");
      return;
    }

    let parsedAllowance: number | null = null;
    if (allowance.trim()) {
      const n = Number(allowance.trim());
      if (!Number.isInteger(n) || n < 1 || n > 20) {
        setError("Kuota tamu harus angka 1–20.");
        return;
      }
      parsedAllowance = n;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        id: guest.id,
        slug: guest.slug,
        ...(canWrite
          ? {
              name: cleanName,
              category: category.trim() || null,
              side: side || null,
              relation: relation.trim() || null,
              personal_note: personalNote.trim() || null,
              is_featured: isFeatured,
              ...(schemaSupportsExtended
                ? {
                    phone: phone.trim() || null,
                    companion_allowance: parsedAllowance,
                  }
                : {}),
            }
          : {}),
        ...(canShare && schemaSupportsExtended ? { share_state: shareState } : {}),
        ...(canManageAttendance && schemaSupportsExtended ? { attended } : {}),
      });
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menyimpan perubahan tamu."));
    } finally {
      setSaving(false);
    }
  };

  const formId = `guest-detail-form-${guest.id}`;

  return (
    <MotionDrawer
      open={Boolean(guest)}
      onClose={onClose}
      side="right"
      busy={saving}
      eyebrow="Profil Tamu"
      title={guest.name}
      description="Mengubah nama tidak memutus tautan undangan atau riwayat RSVP tamu ini."
      ariaLabel={`Detail tamu ${guest.name}`}
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="ws-btn-secondary min-h-[44px] px-4"
          >
            Batal
          </button>
          <button
            type="submit"
            form={formId}
            disabled={saving || (!canWrite && !canShare && !canManageAttendance)}
            className="ws-btn-primary px-5 min-h-[44px] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save size={14} aria-hidden="true" />
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => void handleSubmit(e)}
        className="p-5 space-y-4"
      >
          <label className="block space-y-1">
            <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Nama Tamu</span>
            <input
              type="text"
              maxLength={120}
              disabled={!canWrite}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="ws-input !text-base sm:!text-sm min-h-[44px]"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Nomor WhatsApp (Opsional)</span>
            <input
              type="tel"
              maxLength={32}
              disabled={!canWrite || !schemaSupportsExtended}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081234567890"
              className="ws-input !text-base sm:!text-sm min-h-[44px] tabular-nums"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Grup / Kategori</span>
              <input
                type="text"
                maxLength={60}
                disabled={!canWrite}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="VIP / Keluarga"
                className="ws-input !text-base sm:!text-sm min-h-[44px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Pihak Keluarga</span>
              <select
                disabled={!canWrite}
                value={side}
                onChange={(e) => setSide(e.target.value as "" | "groom" | "bride")}
                className="ws-input !text-base sm:!text-sm min-h-[44px]"
              >
                <option value="">Belum ditentukan</option>
                <option value="groom">Pihak Pria</option>
                <option value="bride">Pihak Wanita</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Relasi / Sapaan</span>
              <input
                type="text"
                maxLength={120}
                disabled={!canWrite}
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                placeholder="Sahabat Kuliah"
                className="ws-input !text-base sm:!text-sm min-h-[44px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Kuota Tamu</span>
              <input
                type="number"
                min={1}
                max={20}
                disabled={!canWrite || !schemaSupportsExtended}
                value={allowance}
                onChange={(e) => setAllowance(e.target.value)}
                placeholder="Ikuti global"
                className="ws-input !text-base sm:!text-sm min-h-[44px] tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Catatan Personal di Sambutan</span>
            <textarea
              rows={3}
              maxLength={500}
              disabled={!canWrite}
              value={personalNote}
              onChange={(e) => setPersonalNote(e.target.value)}
              placeholder="Pesan hangat khusus saat tamu membuka tautan."
              className="ws-input !text-base sm:!text-sm resize-y"
            />
          </label>

          {canWrite && (
            <label className="rounded-[14px] border border-[#dcc8ad] bg-[#faf4ea] px-3.5 py-2.5 min-h-[44px] flex items-center gap-3 font-body text-sm text-[#1e1512] cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`h-5 w-5 rounded-[6px] border shrink-0 inline-flex items-center justify-center transition-colors ${
                  isFeatured
                    ? "border-[#5c1f24] bg-[#5c1f24] text-[#fdf8f1]"
                    : "border-[#cbb495] bg-[#fffdf9] text-transparent"
                }`}
              >
                <Check size={12} strokeWidth={2.7} />
              </span>
              Tandai sebagai tamu khusus
            </label>
          )}

          {canShare && schemaSupportsExtended && (
            <label className="block space-y-1 pt-2 border-t border-[var(--border-subtle)]">
              <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Status Berbagi</span>
              <select
                value={shareState}
                onChange={(e) => setShareState(e.target.value as GuestShareState)}
                className="ws-input !text-base sm:!text-sm min-h-[44px]"
              >
                <option value="not_shared">Belum dibagikan</option>
                <option value="copied">Tautan disalin</option>
                <option value="marked_shared">Ditandai dibagikan</option>
              </select>
            </label>
          )}

          {canManageAttendance && schemaSupportsExtended && (
            <label className="rounded-[14px] border border-[#dcc8ad] bg-[#faf4ea] px-3.5 py-2.5 min-h-[44px] flex items-center gap-3 font-body text-sm text-[#1e1512] cursor-pointer">
              <input
                type="checkbox"
                checked={attended}
                onChange={(e) => setAttended(e.target.checked)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`h-5 w-5 rounded-[6px] border shrink-0 inline-flex items-center justify-center transition-colors ${
                  attended
                    ? "border-[#5c1f24] bg-[#5c1f24] text-[#fdf8f1]"
                    : "border-[#cbb495] bg-[#fffdf9] text-transparent"
                }`}
              >
                <Check size={12} strokeWidth={2.7} />
              </span>
              Sudah check-in hadir di lokasi acara
            </label>
          )}

          {error && (
            <p role="alert" className="font-body text-xs text-[var(--status-error)]">
              {error}
            </p>
          )}
      </form>
    </MotionDrawer>
  );
}

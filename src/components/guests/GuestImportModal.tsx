"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Download, FileUp, Upload } from "lucide-react";
import {
  buildGuestImportTemplateCsv,
  parseGuestCsvImport,
} from "@/src/modules/guests/csv";
import { ModalDialog } from "@/src/components/ui/primitives";
import { getErrorMessage } from "@/src/lib/errors";

interface GuestImportModalProps {
  open: boolean;
  existingNames: string[];
  onClose: () => void;
  onImport: (
    rows: Array<{
      name: string;
      phone: string | null;
      category: string | null;
      side: "groom" | "bride" | null;
      relation: string | null;
      personal_note: string | null;
      companion_allowance: number | null;
    }>,
    duplicateMode: "skip" | "allow_duplicate_name"
  ) => Promise<void>;
}

export function GuestImportModal({
  open,
  existingNames,
  onClose,
  onImport,
}: GuestImportModalProps) {
  const [rawCsv, setRawCsv] = useState("");
  const [duplicateMode, setDuplicateMode] = useState<"skip" | "allow_duplicate_name">("skip");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => {
    if (!rawCsv.trim()) return null;
    return parseGuestCsvImport(rawCsv, existingNames);
  }, [rawCsv, existingNames]);

  const handleDownloadTemplate = () => {
    const csv = buildGuestImportTemplateCsv();
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-daftar-tamu.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setError(null);
    if (file.size > 2 * 1024 * 1024) {
      setError("Ukuran file maksimal 2 MB.");
      return;
    }
    try {
      const text = await file.text();
      setRawCsv(text);
    } catch {
      setError("Gagal membaca file CSV.");
    }
  };

  const handleSubmit = async () => {
    if (!preview || preview.validRows.length === 0 || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onImport(
        preview.validRows.map((r) => ({
          name: r.name,
          phone: r.phone,
          category: r.category,
          side: r.side,
          relation: r.relation,
          personal_note: r.personal_note,
          companion_allowance: r.companion_allowance,
        })),
        duplicateMode
      );
      setRawCsv("");
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengimpor daftar tamu."));
    } finally {
      setSubmitting(false);
    }
  };

  const dupCount =
    (preview?.duplicatesExisting.length ?? 0) + (preview?.duplicatesInFile.length ?? 0);

  return (
    <ModalDialog
      open={open}
      size="lg"
      title="Impor Daftar Tamu (CSV)"
      description="Unggah file CSV (UTF-8, pemisah koma atau titik koma dari Excel) atau tempel data langsung. Untuk file .xlsx, simpan terlebih dahulu sebagai CSV UTF-8."
      busy={submitting}
      onClose={() => {
        if (!submitting) onClose();
      }}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <label className="ws-btn-secondary min-h-[44px] px-4 inline-flex items-center gap-1.5 cursor-pointer text-xs font-medium">
            <FileUp size={14} aria-hidden="true" />
            Pilih File CSV
            <input
              type="file"
              accept=".csv,text/csv,text/plain"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                e.target.value = "";
                void handleFileChange(file);
              }}
            />
          </label>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="ws-btn-secondary min-h-[44px] px-4 inline-flex items-center gap-1.5 text-xs font-medium"
          >
            <Download size={14} aria-hidden="true" />
            Unduh Template CSV
          </button>
        </div>

        <label className="block space-y-1.5">
          <span className="font-body text-xs font-medium text-[var(--text-secondary)] block">Atau Tempel Data CSV</span>
          <textarea
            rows={5}
            value={rawCsv}
            onChange={(e) => {
              setRawCsv(e.target.value);
              setError(null);
            }}
            placeholder={"Nama,Nomor WA,Grup,Pihak,Relasi,Kuota Tamu,Catatan\nBudi Santoso,081234567890,Keluarga,pria,Paman,2,"}
            className="ws-input font-mono !text-base sm:!text-xs resize-y"
          />
        </label>

        {preview && (
          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 ws-card-soft overflow-hidden divide-x divide-y sm:divide-y-0 divide-[var(--border-subtle)]">
              <div className="p-3">
                <p className="font-body text-xs text-[var(--text-tertiary)]">Pemisah</p>
                <p className="font-mono text-sm text-[var(--text-primary)]">
                  {preview.delimiter === ";" ? "Titik koma (;)" : "Koma (,)"}
                </p>
              </div>
              <div className="p-3">
                <p className="font-body text-xs text-[var(--text-tertiary)]">Siap Impor</p>
                <p className="font-body text-xl font-semibold tabular-nums text-[var(--status-success)]">
                  {preview.validRows.length}
                </p>
              </div>
              <div className="p-3">
                <p className="font-body text-xs text-[var(--text-tertiary)]">Nama Duplikat</p>
                <p className="font-body text-xl font-semibold tabular-nums text-[var(--status-warning)]">
                  {dupCount}
                </p>
              </div>
              <div className="p-3">
                <p className="font-body text-xs text-[var(--text-tertiary)]">Perlu Diperbaiki</p>
                <p className="font-body text-xl font-semibold tabular-nums text-[var(--status-error)]">
                  {preview.issues.length}
                </p>
              </div>
            </div>

            {dupCount > 0 && (
              <fieldset className="space-y-2 min-w-0 w-full">
                <legend className="font-body text-xs font-medium text-[var(--text-primary)]">
                  Penanganan Nama yang Sama
                </legend>
                <div className="flex flex-wrap gap-3 font-body text-xs text-[#4a3d35]">
                  <label className="rounded-[12px] border border-[#dcc8ad] bg-[#faf4ea] px-3.5 py-2 inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] cursor-pointer">
                    <input
                      type="radio"
                      name="dup-mode"
                      checked={duplicateMode === "skip"}
                      onChange={() => setDuplicateMode("skip")}
                      className="accent-[#5c1f24]"
                    />
                    Lewati nama duplikat (disarankan)
                  </label>
                  <label className="rounded-[12px] border border-[#dcc8ad] bg-[#faf4ea] px-3.5 py-2 inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] cursor-pointer">
                    <input
                      type="radio"
                      name="dup-mode"
                      checked={duplicateMode === "allow_duplicate_name"}
                      onChange={() => setDuplicateMode("allow_duplicate_name")}
                      className="accent-[#5c1f24]"
                    />
                    Tetap buat sebagai tamu terpisah (tautan unik berbeda)
                  </label>
                </div>
              </fieldset>
            )}

            {preview.issues.length > 0 && (
              <div className="rounded-[16px] border border-[var(--status-error-border)] bg-[var(--status-error-bg)] p-3.5 space-y-1 max-h-32 overflow-y-auto">
                <p className="font-body text-xs font-medium text-[var(--status-error)] inline-flex items-center gap-1.5">
                  <AlertCircle size={13} aria-hidden="true" />
                  Baris bermasalah dilewati otomatis:
                </p>
                <ul className="space-y-0.5 font-body text-xs text-[var(--text-secondary)]">
                  {preview.issues.slice(0, 12).map((issue, idx) => (
                    <li key={`${issue.rowNumber}-${idx}`}>
                      Baris {issue.rowNumber} ({issue.rawName || "kosong"}): {issue.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {preview.validRows.length > 0 && (
              <div className="rounded-[16px] border border-[#dcc8ad] overflow-x-auto max-h-48 overflow-y-auto">
                <table className="w-full text-left font-body text-xs">
                  <thead className="bg-[#f5ecdd] border-b border-[#dcc8ad] text-[#6c5b50] sticky top-0">
                    <tr>
                      <th className="px-3 py-2 font-medium">Nama</th>
                      <th className="px-3 py-2 font-medium">WA</th>
                      <th className="px-3 py-2 font-medium">Grup</th>
                      <th className="px-3 py-2 font-medium">Pihak</th>
                      <th className="px-3 py-2 font-medium">Kuota</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {preview.validRows.slice(0, 20).map((row) => (
                      <tr key={row.rowNumber}>
                        <td className="px-3 py-1.5 text-[var(--text-primary)]">{row.name}</td>
                        <td className="px-3 py-1.5 tabular-nums text-[var(--text-secondary)]">{row.phone ?? "—"}</td>
                        <td className="px-3 py-1.5 text-[var(--text-secondary)]">{row.category ?? "—"}</td>
                        <td className="px-3 py-1.5 text-[var(--text-secondary)]">
                          {row.side === "groom" ? "Pria" : row.side === "bride" ? "Wanita" : "—"}
                        </td>
                        <td className="px-3 py-1.5 tabular-nums text-[var(--text-secondary)]">
                          {row.companion_allowance ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="font-body text-xs text-[var(--status-error)]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 sm:gap-3 pt-3 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="ws-btn-secondary min-h-[44px] px-4"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={submitting || !preview || preview.validRows.length === 0}
            onClick={() => void handleSubmit()}
            className="ws-btn-primary px-6 min-h-[44px] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Upload size={14} aria-hidden="true" />
            {submitting
              ? "Mengimpor..."
              : `Impor ${preview?.validRows.length ?? 0} Tamu`}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}

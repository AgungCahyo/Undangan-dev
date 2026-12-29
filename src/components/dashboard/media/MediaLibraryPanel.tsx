"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Trash2, Upload, X } from "lucide-react";
import { CURATED_STUDIO_MEDIA } from "@/src/lib/validation/media";
import { getErrorMessage } from "@/src/lib/errors";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import {
  fetchMediaLibraryCached,
  getCachedMediaLibrary,
  prependCachedImageAsset,
  removeCachedMediaAsset,
} from "@/src/lib/media-library-cache";
import { useToast } from "@/src/components/ui/Toast";

export interface UploadedMediaAsset {
  id: string;
  storagePath: string;
  mimeType: string;
  byteSize: number;
  altText: string;
  createdAt: string;
  publicUrl: string;
}

interface MediaLibraryPanelProps {
  invitationId: string;
  canEdit: boolean;
  onSelectUrl?: (url: string) => void;
  selectedUrl?: string;
  onClose?: () => void;
}

function formatKb(bytes: number): string {
  if (!bytes) return "0 KB";
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const MAX_UPLOAD_EDGE_PX = 1920;

async function optimizeImageForUpload(file: File): Promise<File> {
  if (file.type !== "image/jpeg" && file.type !== "image/webp") {
    return file;
  }
  try {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("decode_failed"));
        el.src = url;
      });
      const maxEdge = Math.max(img.naturalWidth, img.naturalHeight);
      if (!maxEdge || maxEdge <= MAX_UPLOAD_EDGE_PX) {
        return file;
      }
      const scale = MAX_UPLOAD_EDGE_PX / maxEdge;
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, w, h);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), file.type, 0.85)
      );
      if (!blob || blob.size <= 0 || blob.size >= file.size) {
        return file;
      }
      return new File([blob], file.name, { type: file.type });
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return file;
  }
}

export function MediaLibraryPanel({
  invitationId,
  canEdit,
  onSelectUrl,
  selectedUrl,
  onClose,
}: MediaLibraryPanelProps) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [assets, setAssets] = useState<UploadedMediaAsset[]>(
    () => getCachedMediaLibrary(invitationId)?.assets ?? []
  );
  const [loading, setLoading] = useState(
    () => !getCachedMediaLibrary(invitationId)
  );
  const [uploading, setUploading] = useState(false);
  const [altText, setAltText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchMediaLibraryCached(invitationId);
        if (!active) return;
        setAssets(data.assets);
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err, "Gagal memuat perpustakaan media."));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [invitationId]);

  const handleUpload = async (file: File | undefined) => {
    if (!file || !canEdit || uploading) return;
    setUploading(true);
    setError(null);
    try {
      const uploadFile = await optimizeImageForUpload(file);
      const form = new FormData();
      form.append("file", uploadFile);
      if (altText.trim()) form.append("altText", altText.trim());

      const res = await fetch(`/api/dashboard/invitations/${invitationId}/media`, {
        method: "POST",
        body: form,
      });
      const json = (await res.json().catch(() => ({}))) as {
        asset?: UploadedMediaAsset;
        error?: string;
      };
      if (!res.ok || !json.asset) {
        throw new Error(json.error || "Gagal mengunggah foto.");
      }

      prependCachedImageAsset(invitationId, json.asset);
      setAssets((prev) => [json.asset!, ...prev]);
      setAltText("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (onSelectUrl && json.asset.publicUrl) {
        onSelectUrl(json.asset.publicUrl);
      }
      toast.success("Foto berhasil diunggah.");
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal mengunggah gambar.");
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!canEdit) return;
    setError(null);
    try {
      const res = await fetch(`/api/dashboard/invitations/${invitationId}/media`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Gagal menghapus media.");
      removeCachedMediaAsset(invitationId, assetId);
      setAssets((prev) => prev.filter((a) => a.id !== assetId));
      setConfirmDeleteId(null);
      toast.success("Media berhasil dihapus.");
    } catch (err) {
      const msg = getErrorMessage(err, "Gagal menghapus media.");
      setError(msg);
      toast.error(msg);
    }
  };

  const handleCopyOrPick = async (url: string) => {
    if (onSelectUrl) {
      onSelectUrl(url);
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      toast.success("URL media disalin.");
      setTimeout(() => setCopiedUrl((c) => (c === url ? null : c)), 2000);
    } catch {
      setError(`Salin manual: ${url}`);
      toast.warning("Tidak dapat menyalin otomatis. Salin URL secara manual.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="ws-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-body text-sm font-semibold text-[var(--text-primary)]">
              {onSelectUrl ? "Pilih atau Unggah Foto" : "Perpustakaan Media Undangan"}
            </p>
            <p className="font-body text-xs text-[var(--text-tertiary)] mt-0.5">
              Format JPEG, PNG, atau WEBP maksimal 5 MB.
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pemilih media"
              className="rounded-lg border border-[var(--border-subtle)] p-2 min-h-[44px] min-w-[44px] sm:min-h-[38px] sm:min-w-[38px] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--ws-soft)]"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {canEdit && (
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] items-end pt-1">
            <div>
              <label className="font-body text-xs font-medium text-[var(--text-secondary)] block mb-1">Keterangan Foto (Opsional)</label>
              <input
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Mis. Foto Prewedding Utama"
                maxLength={120}
                className="ws-input !text-base sm:!text-sm min-h-[44px]"
              />
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleUpload(e.target.files?.[0])}
                className="sr-only"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="ws-btn-primary inline-flex items-center gap-2 whitespace-nowrap shrink-0 min-h-[44px] px-5"
              >
                <Upload size={14} />
                {uploading ? "Mengunggah..." : "Unggah Foto"}
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl font-body text-xs text-red-700 border border-red-200 bg-red-50 px-3 py-2">
            {error}
          </p>
        )}
      </div>

      <div className="ws-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-body text-sm font-semibold text-[var(--text-primary)]">Foto Unggahan Anda</p>
          <span className="font-body text-xs tabular-nums text-[var(--text-tertiary)]">
            {assets.length} berkas · {formatKb(assets.reduce((sum, asset) => sum + asset.byteSize, 0))}
          </span>
        </div>

        {loading ? (
          <p className="py-6 text-center font-body text-sm text-[var(--text-tertiary)]">
            Memuat galeri media...
          </p>
        ) : assets.length === 0 ? (
          <p className="py-6 text-center font-body text-sm text-[var(--text-secondary)]">
            Belum ada foto yang diunggah untuk undangan ini. Anda dapat mengunggah foto baru atau memilih aset studio di bawah.
          </p>
        ) : (
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
            {assets.map((asset) => {
              const isSelected = selectedUrl === asset.publicUrl;
              return (
                <div
                  key={asset.id}
                  className={`border bg-[var(--bg-primary)] flex flex-col ${
                    isSelected ? "border-[var(--accent)]" : "border-[var(--border-subtle)]"
                  }`}
                >
                  <div className="aspect-square bg-[var(--bg-secondary)] overflow-hidden flex items-center justify-center">
                    {asset.publicUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolvePreviewImageUrl(asset.publicUrl, 384)}
                        alt={asset.altText || "Media undangan"}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImagePlus size={18} className="text-[var(--text-tertiary)]" />
                    )}
                  </div>
                  <div className="p-2.5 space-y-2">
                    <p className="font-body text-xs text-[var(--text-primary)] truncate">
                      {asset.altText || "Foto undangan"}
                    </p>
                    <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)]">
                      {formatKb(asset.byteSize)}
                    </p>
                    <div className="flex items-center justify-between gap-1.5 pt-1">
                      <button
                        type="button"
                        disabled={!asset.publicUrl}
                        onClick={() => void handleCopyOrPick(asset.publicUrl)}
                        className="flex-1 min-h-[44px] sm:min-h-0 whitespace-nowrap shrink-0 border border-[var(--border)] px-2 py-1 font-body text-xs text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                      >
                        {onSelectUrl
                          ? isSelected
                            ? "Terpilih"
                            : "Pilih"
                          : copiedUrl === asset.publicUrl
                            ? "Tersalin"
                            : "Salin URL"}
                      </button>
                      {canEdit && (
                        confirmDeleteId === asset.id ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteAsset(asset.id)}
                            className="min-h-[44px] sm:min-h-0 whitespace-nowrap shrink-0 border border-red-600 bg-red-600 px-2.5 py-1 font-body text-xs text-white"
                          >
                            Hapus
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(asset.id)}
                            aria-label="Hapus media"
                            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center whitespace-nowrap shrink-0 border border-[var(--border-subtle)] p-1 text-[var(--text-tertiary)] hover:text-red-700"
                          >
                            <Trash2 size={14} className="sm:w-3 sm:h-3" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="ws-card p-5 sm:p-6 space-y-4">
        <p className="font-body text-sm font-semibold text-[var(--text-primary)]">Koleksi Foto Bawaan</p>
        <div className="grid gap-3 grid-cols-3 sm:grid-cols-5">
          {CURATED_STUDIO_MEDIA.map((item) => {
            const active = selectedUrl === item.url;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleCopyOrPick(item.url)}
                className={`group rounded-xl overflow-hidden border text-left transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--bg-secondary)]"
                    : "border-[var(--border-subtle)] hover:border-[var(--border)]"
                }`}
              >
                <div className="aspect-square overflow-hidden bg-[var(--bg-secondary)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl(item.url, 384)}
                    alt={item.label}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-2 flex items-center justify-between gap-1">
                  <span className="font-body text-xs text-[var(--text-secondary)] truncate">
                    {item.label}
                  </span>
                  {copiedUrl === item.url && <Check size={11} className="text-emerald-700 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

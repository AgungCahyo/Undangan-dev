"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Eye, EyeOff, RefreshCw, Search } from "lucide-react";
import { LoadingRows } from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import type { ModerationStatus } from "@/src/types/moderation";

interface ShareWishItem {
  id: string | number;
  name: string;
  message: string;
  created_at: string;
  status: ModerationStatus;
  is_pinned?: boolean;
}

interface SharePhotoItem {
  id: string;
  created_at: string;
  guest_name: string;
  storage_path: string;
  status: ModerationStatus;
  publicUrl: string;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function statusLabel(status: ModerationStatus): string {
  if (status === "approved") return "Tampil";
  if (status === "hidden") return "Tersembunyi";
  return "Menunggu";
}

function statusClass(status: ModerationStatus): string {
  if (status === "approved") return "text-[var(--status-success)] font-medium";
  if (status === "hidden") return "text-[var(--status-warning)] font-medium";
  return "text-[var(--ws-text-secondary)] font-medium";
}

export function ShareWishesModerationPanel({ token }: { token: string }) {
  const toast = useToast();
  const [wishes, setWishes] = useState<ShareWishItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | ModerationStatus>("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | number | null>(null);

  const loadWishes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/wishes`, {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        wishes?: ShareWishItem[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Gagal memuat ucapan tamu.");
      setWishes(json.wishes ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat ucapan tamu.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/wishes`, {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => ({}))) as {
          wishes?: ShareWishItem[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Gagal memuat ucapan tamu.");
        setWishes(json.wishes ?? []);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat ucapan tamu.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const handleModerate = async (wishId: string | number, nextStatus: "approved" | "hidden") => {
    setBusyId(wishId);
    setError(null);
    try {
      const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/wishes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishId, status: nextStatus }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal memperbarui status ucapan.");
      }
      setWishes((prev) =>
        prev.map((w) => (w.id === wishId ? { ...w, status: nextStatus } : w))
      );
      toast.success(nextStatus === "approved" ? "Ucapan ditampilkan." : "Ucapan disembunyikan.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui status ucapan.";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = useMemo(
    () => wishes.filter((w) => w.status === "pending").length,
    [wishes]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return wishes.filter((w) => {
      if (filter !== "all" && w.status !== filter) return false;
      if (!q) return true;
      return w.name.toLowerCase().includes(q) || w.message.toLowerCase().includes(q);
    });
  }, [wishes, filter, search]);

  return (
    <section className="ws-card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-[var(--ws-border-subtle)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["all", `Semua (${wishes.length})`],
                ["approved", "Tampil"],
                ...(pendingCount > 0 ? ([["pending", `Menunggu (${pendingCount})`]] as const) : []),
                ["hidden", "Tersembunyi"],
              ] as Array<["all" | ModerationStatus, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                  filter === key
                    ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white"
                    : "border-[var(--ws-border-subtle)] text-[var(--ws-text-secondary)] hover:border-[var(--ws-border)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void loadWishes()}
            disabled={loading}
            className="ws-btn-secondary !min-h-[44px] sm:!min-h-[36px] !px-3 !text-xs inline-flex items-center gap-1.5"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Muat ulang
          </button>
        </div>
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ws-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pengirim atau isi ucapan..."
            className="ws-input !pl-9 !text-base sm:!text-sm"
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="p-4 text-sm text-[var(--status-error)] border-b border-[var(--ws-border-subtle)]">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="p-4 sm:p-5">
          <LoadingRows rows={4} />
        </div>
      ) : filtered.length === 0 ? (
        <p className="p-10 text-center text-sm text-[var(--ws-text-secondary)]">
          {wishes.length === 0
            ? "Belum ada ucapan yang masuk dari tamu."
            : "Tidak ada ucapan yang sesuai dengan filter."}
        </p>
      ) : (
        <div className="divide-y divide-[var(--ws-border-subtle)]">
          {filtered.map((wish) => {
            const isBusy = busyId === wish.id;
            return (
              <article key={wish.id} className="p-4 sm:p-5 space-y-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-base font-semibold text-[var(--ws-text)] break-words">
                    {wish.name}
                  </p>
                  <p className="text-xs text-[var(--ws-text-muted)] tabular-nums">
                    <span className={statusClass(wish.status)}>{statusLabel(wish.status)}</span>
                    {formatShortDate(wish.created_at) ? ` · ${formatShortDate(wish.created_at)}` : ""}
                  </p>
                  <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed break-words">
                    {wish.message}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {wish.status !== "approved" ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleModerate(wish.id, "approved")}
                      className="ws-btn-secondary !min-h-[44px] sm:!min-h-[38px] !px-3.5 !text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                      {wish.status === "pending" ? <Check size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
                      {wish.status === "pending" ? "Setujui" : "Tampilkan"}
                    </button>
                  ) : null}
                  {wish.status !== "hidden" ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleModerate(wish.id, "hidden")}
                      className="ws-btn-secondary !min-h-[44px] sm:!min-h-[38px] !px-3.5 !text-xs inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <EyeOff size={13} aria-hidden="true" />
                      Sembunyikan
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function SharePhotoWallModerationPanel({
  token,
  invitationSlug,
}: {
  token: string;
  invitationSlug?: string;
}) {
  const toast = useToast();
  const [photos, setPhotos] = useState<SharePhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | ModerationStatus>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/photos`, {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => ({}))) as {
        photos?: SharePhotoItem[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Gagal memuat foto PhotoWall.");
      setPhotos(json.photos ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat foto PhotoWall.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/photos`, {
          cache: "no-store",
        });
        const json = (await res.json().catch(() => ({}))) as {
          photos?: SharePhotoItem[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Gagal memuat foto PhotoWall.");
        setPhotos(json.photos ?? []);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat foto PhotoWall.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const handleModerate = async (photoId: string, nextStatus: "approved" | "hidden") => {
    setBusyId(photoId);
    setError(null);
    try {
      const res = await fetch(`/api/share/edit/${encodeURIComponent(token)}/photos`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId, status: nextStatus }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal memperbarui status foto.");
      }
      setPhotos((prev) =>
        prev.map((p) => (p.id === photoId ? { ...p, status: nextStatus } : p))
      );
      toast.success(
        nextStatus === "approved" ? "Foto ditampilkan di PhotoWall." : "Foto disembunyikan."
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memperbarui status foto.";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = useMemo(
    () => photos.filter((p) => p.status === "pending").length,
    [photos]
  );

  const filtered = useMemo(() => {
    return photos.filter((p) => {
      if (filter !== "all" && p.status !== filter) return false;
      return true;
    });
  }, [photos, filter]);

  return (
    <section className="space-y-4">
      <div className="ws-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-[var(--ws-text)]">Moderasi PhotoWall</p>
          <p className="text-xs text-[var(--ws-text-secondary)]">
            Pilih foto tamu yang ditampilkan atau disembunyikan di layar acara.
          </p>
        </div>
        {invitationSlug ? (
          <Link
            href={`/i/${invitationSlug}/wall`}
            target="_blank"
            rel="noopener noreferrer"
            className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-3.5 !text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            Buka Layar PhotoWall
            <ExternalLink size={12} aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <div className="ws-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[var(--ws-border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["all", `Semua (${photos.length})`],
                ["approved", "Tampil"],
                ...(pendingCount > 0 ? ([["pending", `Menunggu (${pendingCount})`]] as const) : []),
                ["hidden", "Tersembunyi"],
              ] as Array<["all" | ModerationStatus, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                  filter === key
                    ? "border-[var(--ws-primary)] bg-[var(--ws-primary)] text-white"
                    : "border-[var(--ws-border-subtle)] text-[var(--ws-text-secondary)] hover:border-[var(--ws-border)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void loadPhotos()}
            disabled={loading}
            className="ws-btn-secondary !min-h-[44px] sm:!min-h-[36px] !px-3 !text-xs inline-flex items-center gap-1.5"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Muat ulang
          </button>
        </div>

        {error ? (
          <p role="alert" className="p-4 text-sm text-[var(--status-error)] border-b border-[var(--ws-border-subtle)]">
            {error}
          </p>
        ) : null}

        {loading ? (
          <div className="p-4 sm:p-5">
            <LoadingRows rows={4} />
          </div>
        ) : filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-[var(--ws-text-secondary)]">
            {photos.length === 0
              ? "Belum ada foto tamu yang masuk untuk ditampilkan."
              : "Tidak ada foto pada filter ini."}
          </p>
        ) : (
          <div className="p-3 sm:p-5 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            {filtered.map((photo) => {
              const isBusy = busyId === photo.id;
              return (
                <article
                  key={photo.id}
                  className="rounded-xl border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] overflow-hidden flex flex-col"
                >
                  <div className="aspect-[3/4] bg-[var(--ws-soft)] overflow-hidden flex items-center justify-center">
                    {photo.publicUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={photo.publicUrl}
                        alt={`Foto oleh ${photo.guest_name || "Tamu"}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-[var(--ws-text-muted)] px-3 text-center">
                        Pratinjau tidak tersedia
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 sm:p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[var(--ws-text)] truncate">
                        {photo.guest_name || "Tamu Undangan"}
                      </p>
                      <p className="text-xs text-[var(--ws-text-muted)] tabular-nums">
                        <span className={statusClass(photo.status)}>{statusLabel(photo.status)}</span>
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {photo.status !== "approved" ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleModerate(photo.id, "approved")}
                          className="ws-btn-secondary w-full !min-h-[44px] sm:!min-h-[36px] !px-2 !text-xs inline-flex items-center justify-center gap-1 disabled:opacity-60"
                        >
                          {photo.status === "pending" ? <Check size={12} aria-hidden="true" /> : <Eye size={12} aria-hidden="true" />}
                          {photo.status === "pending" ? "Setujui" : "Tampilkan"}
                        </button>
                      ) : null}
                      {photo.status !== "hidden" ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleModerate(photo.id, "hidden")}
                          className="ws-btn-secondary w-full !min-h-[44px] sm:!min-h-[36px] !px-2 !text-xs inline-flex items-center justify-center gap-1 disabled:opacity-60"
                        >
                          <EyeOff size={12} aria-hidden="true" />
                          Sembunyikan
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

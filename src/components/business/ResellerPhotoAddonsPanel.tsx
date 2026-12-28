"use client";

import { useCallback, useEffect, useState } from "react";
import { Camera, Coins, MonitorPlay, RefreshCw } from "lucide-react";
import {
  formatPoints,
  type ResellerAddonConfigRow,
} from "@/src/modules/reseller/point-helpers";
import {
  ConfirmDialog,
  InlineFeedback,
  StatusText,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";
import type { SimpleResellerInvitation } from "./ResellerPointsPanel";

interface ResellerPhotoAddonsPanelProps {
  workspaceId: string;
  accountStatus: "active" | "suspended";
  invitations: SimpleResellerInvitation[];
  availablePoints: number;
  lockedInvitationId?: string;
  highlighted?: boolean;
  onPointsUpdated?: (availablePoints: number) => void;
  onUpdated?: () => Promise<void> | void;
}

interface AddonsApiResponse {
  schemaReady?: boolean;
  addons?: ResellerAddonConfigRow[];
  availablePoints?: number;
  balancePoints?: number;
  invitationId?: string | null;
  entitlements?: {
    photoBooth: boolean;
    photoWall: boolean;
  } | null;
  error?: string;
}

function makeAddonRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  }
  return `addon_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function ResellerPhotoAddonsPanel({
  workspaceId,
  accountStatus,
  invitations,
  availablePoints,
  lockedInvitationId,
  highlighted = false,
  onPointsUpdated,
  onUpdated,
}: ResellerPhotoAddonsPanelProps) {
  const toast = useToast();
  const [selectedInvId, setSelectedInvId] = useState<string>(
    lockedInvitationId ?? invitations[0]?.id ?? ""
  );
  const [schemaReady, setSchemaReady] = useState(true);
  const [addons, setAddons] = useState<ResellerAddonConfigRow[]>([]);
  const [entitlements, setEntitlements] = useState<{
    photoBooth: boolean;
    photoWall: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasingCode, setPurchasingCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAddon, setConfirmAddon] = useState<ResellerAddonConfigRow | null>(null);

  const effectiveInvId = lockedInvitationId
    ? lockedInvitationId
    : selectedInvId && invitations.some((i) => i.id === selectedInvId)
      ? selectedInvId
      : (invitations[0]?.id ?? "");

  const selectedInvitation = invitations.find((i) => i.id === effectiveInvId) ?? null;
  const isSuspended = accountStatus === "suspended";

  const fetchAddons = useCallback(
    async (invId: string) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ workspaceId });
        if (invId) params.set("invitationId", invId);
        const res = await fetch(`/api/business/points/addons?${params.toString()}`, {
          cache: "no-store",
        });
        const body = (await res.json().catch(() => ({}))) as AddonsApiResponse;
        if (!res.ok) {
          setError(body.error ?? "Gagal memuat status layanan tambahan PhotoBooth & PhotoWall.");
          return;
        }
        setSchemaReady(Boolean(body.schemaReady ?? true));
        setAddons(body.addons ?? []);
        setEntitlements(body.entitlements ?? null);
        if (typeof body.availablePoints === "number") {
          onPointsUpdated?.(body.availablePoints);
        }
      } catch {
        setError("Koneksi gagal saat memuat daftar layanan tambahan.");
      } finally {
        setLoading(false);
      }
    },
    [workspaceId, onPointsUpdated]
  );

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ workspaceId });
    if (effectiveInvId) params.set("invitationId", effectiveInvId);
    fetch(`/api/business/points/addons?${params.toString()}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as AddonsApiResponse;
        if (!active) return;
        if (!res.ok) {
          setError(body.error ?? "Gagal memuat status layanan tambahan PhotoBooth & PhotoWall.");
          return;
        }
        setSchemaReady(Boolean(body.schemaReady ?? true));
        setAddons(body.addons ?? []);
        setEntitlements(body.entitlements ?? null);
        if (typeof body.availablePoints === "number") {
          onPointsUpdated?.(body.availablePoints);
        }
      })
      .catch(() => {
        if (active) setError("Koneksi gagal saat memuat daftar layanan tambahan.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workspaceId, effectiveInvId, onPointsUpdated]);

  const isAddonAlreadyActive = (addon: ResellerAddonConfigRow): boolean => {
    if (!entitlements) return false;
    const needsBooth = Boolean(addon.features.photoBooth);
    const needsWall = Boolean(addon.features.photoWall);
    if (needsBooth && needsWall) {
      return entitlements.photoBooth && entitlements.photoWall;
    }
    if (needsBooth) return entitlements.photoBooth;
    if (needsWall) return entitlements.photoWall;
    return false;
  };

  const handlePurchase = async (addon: ResellerAddonConfigRow) => {
    if (!selectedInvitation || isSuspended || purchasingCode) return;
    setPurchasingCode(addon.code);
    setError(null);
    try {
      const res = await fetch("/api/business/points/addons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          invitationId: selectedInvitation.id,
          addonCode: addon.code,
          clientRequestId: makeAddonRequestId(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        duplicate?: boolean;
        availablePoints?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Gagal mengaktifkan layanan tambahan.");
      }
      if (typeof json.availablePoints === "number") {
        onPointsUpdated?.(json.availablePoints);
      }
      await fetchAddons(selectedInvitation.id);
      await onUpdated?.();
      toast.success(
        json.duplicate
          ? `${addon.name} sudah aktif sebelumnya untuk "${selectedInvitation.title}".`
          : `${addon.name} berhasil diaktifkan untuk "${selectedInvitation.title}".`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengaktifkan layanan tambahan.");
    } finally {
      setPurchasingCode(null);
    }
  };

  return (
    <div
      className={`border bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-5 ${
        highlighted ? "border-2 border-[var(--accent)]" : "border-[var(--border)]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
            Layanan Tambahan PhotoBooth &amp; PhotoWall
          </h2>
          <p className="font-body text-xs text-[var(--text-secondary)]">
            Gunakan saldo poin reseller yang sama. Layanan terikat pada undangan ini dan tetap
            aktif tanpa biaya ulang saat undangan diaktifkan kembali.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchAddons(effectiveInvId)}
          className="btn-editorial-sm inline-flex items-center gap-1.5"
          disabled={loading}
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          Muat Ulang
        </button>
      </div>

      {!schemaReady && (
        <InlineFeedback
          kind="info"
          message="Layanan tambahan PhotoBooth & PhotoWall belum tersedia saat ini. Silakan coba kembali beberapa saat lagi atau hubungi tim KalaNikah."
        />
      )}

      {error && (
        <InlineFeedback kind="error" message={error} onDismiss={() => setError(null)} />
      )}

      {invitations.length === 0 ? (
        <p className="font-body text-sm text-[var(--text-secondary)]">
          Buat undangan terlebih dahulu untuk mengelola layanan tambahan PhotoBooth atau PhotoWall.
        </p>
      ) : (
        <div className="space-y-5">
          <div className="grid md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-7 space-y-1.5">
              {lockedInvitationId && selectedInvitation ? (
                <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5">
                  <p className="font-body text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
                    Undangan Terpilih
                  </p>
                  <p className="font-body text-sm font-medium text-[var(--text-primary)] truncate">
                    {selectedInvitation.title}{" "}
                    <span className="font-mono text-xs text-[var(--text-secondary)]">
                      (/i/{selectedInvitation.slug})
                    </span>
                  </p>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="rp-addon-invitation"
                    className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
                  >
                    Pilih Undangan Klien
                  </label>
                  <select
                    id="rp-addon-invitation"
                    value={effectiveInvId}
                    onChange={(e) => setSelectedInvId(e.target.value)}
                    className="w-full min-h-[42px] border border-[var(--border)] bg-[var(--bg-primary)] px-3 py-2 font-body text-sm text-[var(--text-primary)]"
                  >
                    {invitations.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.title} (/i/{inv.slug})
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
            <div className="md:col-span-5 grid grid-cols-2 gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5">
              <div className="space-y-0.5">
                <p className="font-body text-[11px] text-[var(--text-tertiary)] flex items-center gap-1">
                  <Camera size={12} aria-hidden="true" />
                  PhotoBooth
                </p>
                {loading ? (
                  <span className="inline-block h-4 w-16 bg-[var(--bg-secondary)] animate-pulse" />
                ) : (
                  <StatusText
                    tone={entitlements?.photoBooth ? "success" : "neutral"}
                    label={entitlements?.photoBooth ? "Aktif" : "Belum Aktif"}
                  />
                )}
              </div>
              <div className="space-y-0.5 border-l border-[var(--border-subtle)] pl-3">
                <p className="font-body text-[11px] text-[var(--text-tertiary)] flex items-center gap-1">
                  <MonitorPlay size={12} aria-hidden="true" />
                  PhotoWall
                </p>
                {loading ? (
                  <span className="inline-block h-4 w-16 bg-[var(--bg-secondary)] animate-pulse" />
                ) : (
                  <StatusText
                    tone={entitlements?.photoWall ? "success" : "neutral"}
                    label={entitlements?.photoWall ? "Aktif" : "Belum Aktif"}
                  />
                )}
              </div>
            </div>
          </div>

          {addons.length === 0 ? (
            <div className="border border-dashed border-[var(--border)] bg-[var(--bg-primary)] p-5 space-y-1.5">
              <p className="font-body text-sm font-medium text-[var(--text-primary)]">
                Tarif poin layanan tambahan belum diaktifkan oleh admin platform.
              </p>
              <p className="font-body text-xs text-[var(--text-secondary)]">
                Layanan tambahan PhotoBooth, PhotoWall, dan bundel akan dapat diaktifkan di sini
                menggunakan saldo poin yang sama setelah biaya poin resmi disetujui. Undangan lama
                yang sudah memiliki akses tetap aktif tanpa pengurangan poin.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {addons.map((addon) => {
                const alreadyActive = isAddonAlreadyActive(addon);
                const enoughPoints = availablePoints >= addon.pointCost;
                const busy = purchasingCode === addon.code;

                return (
                  <article
                    key={addon.code}
                    className="border border-[var(--border)] bg-[var(--bg-primary)] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <p className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--accent)] inline-flex items-center gap-1">
                        <Coins size={12} aria-hidden="true" />
                        {formatPoints(addon.pointCost)}
                      </p>
                      <h3 className="font-display text-2xl font-light text-[var(--text-primary)]">
                        {addon.name}
                      </h3>
                      {addon.description && (
                        <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                          {addon.description}
                        </p>
                      )}
                    </div>

                    {alreadyActive ? (
                      <div className="py-2">
                        <StatusText tone="success" label="Sudah Aktif di Undangan Ini" />
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={
                          isSuspended ||
                          !selectedInvitation ||
                          !enoughPoints ||
                          purchasingCode !== null ||
                          !schemaReady
                        }
                        onClick={() => setConfirmAddon(addon)}
                        className="btn-editorial-filled w-full min-h-[40px] disabled:opacity-50"
                      >
                        {busy
                          ? "Mengaktifkan…"
                          : !enoughPoints
                            ? `Butuh ${formatPoints(addon.pointCost)}`
                            : `Aktifkan (${formatPoints(addon.pointCost)})`}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmAddon !== null && selectedInvitation !== null}
        title={confirmAddon ? `Aktifkan ${confirmAddon.name}?` : "Aktifkan Layanan Tambahan"}
        description={
          confirmAddon && selectedInvitation
            ? `Poin akan dipotong dari saldo reseller Anda untuk mengaktifkan ${confirmAddon.name} pada undangan "${selectedInvitation.title}". Fitur ini mengikuti masa aktif undangan dan tidak menagih ulang saat aktivasi ulang.`
            : ""
        }
        confirmLabel={
          confirmAddon
            ? `Gunakan ${formatPoints(confirmAddon.pointCost)}`
            : "Aktifkan"
        }
        cancelLabel="Batal"
        busy={purchasingCode !== null}
        onCancel={() => setConfirmAddon(null)}
        onConfirm={() => {
          const target = confirmAddon;
          setConfirmAddon(null);
          if (target) void handlePurchase(target);
        }}
      >
        {confirmAddon && selectedInvitation && (
          <dl className="divide-y divide-[var(--border-subtle)] border border-[var(--border)] bg-[var(--bg-primary)] px-4 font-body text-xs">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Undangan</dt>
              <dd className="text-[var(--text-primary)] font-medium text-right">
                {selectedInvitation.title}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Saldo Poin Saat Ini</dt>
              <dd className="tabular-nums text-[var(--text-primary)]">
                {formatPoints(availablePoints)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Biaya Layanan Tambahan</dt>
              <dd className="tabular-nums text-[var(--text-primary)]">
                − {formatPoints(confirmAddon.pointCost)}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[var(--text-tertiary)]">Sisa Saldo Setelahnya</dt>
              <dd className="font-medium tabular-nums text-[var(--text-primary)]">
                {formatPoints(Math.max(0, availablePoints - confirmAddon.pointCost))}
              </dd>
            </div>
          </dl>
        )}
      </ConfirmDialog>
    </div>
  );
}

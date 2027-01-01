"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Camera, MonitorPlay, RefreshCw } from "lucide-react";
import { KalaPoinIcon } from "@/src/components/brand/KalaPoinIcon";
import {
  RESELLER_ADDON_COMPARE_AT_KALAPOIN,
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
  onTopUpPoints?: () => void;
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
  onTopUpPoints,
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
      className={`ws-card p-5 sm:p-6 space-y-5 ${
        highlighted ? "ring-2 ring-[var(--ws-accent)]/40" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--ws-border-subtle)] pb-4">
        <div className="space-y-1 min-w-0">
          <h2 className="text-lg font-semibold tracking-[-0.015em] text-[var(--ws-text)]">
            Layanan Tambahan PhotoBooth &amp; PhotoWall
          </h2>
          <p className="text-xs leading-relaxed text-[var(--ws-text-secondary)]">
            Gunakan KalaPoin reseller yang sama. Layanan terikat pada undangan ini dan tetap
            aktif tanpa biaya ulang saat undangan diaktifkan kembali.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchAddons(effectiveInvId)}
          aria-label="Segarkan layanan tambahan"
          title="Segarkan"
          className="ws-btn-secondary !px-2.5 !min-h-[44px] !min-w-[44px] sm:!min-h-[38px] sm:!min-w-[38px] shrink-0"
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden="true" />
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
            <div className="md:col-span-7 space-y-1.5 min-w-0">
              {lockedInvitationId && selectedInvitation ? (
                <div className="rounded-[12px] border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] px-3.5 py-2.5 min-w-0">
                  <p className="text-xs font-medium text-[var(--ws-text-muted)]">
                    Undangan terpilih
                  </p>
                  <p className="text-sm font-semibold text-[var(--ws-text)] truncate">
                    {selectedInvitation.title}{" "}
                    <span className="font-mono text-xs font-normal text-[var(--ws-text-secondary)]">
                      (/i/{selectedInvitation.slug})
                    </span>
                  </p>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="rp-addon-invitation"
                    className="block text-xs font-medium text-[var(--ws-text-secondary)]"
                  >
                    Pilih undangan klien
                  </label>
                  <select
                    id="rp-addon-invitation"
                    value={effectiveInvId}
                    onChange={(e) => setSelectedInvId(e.target.value)}
                    className="input-box"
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
            <div className="md:col-span-5 grid grid-cols-2 gap-3 rounded-[12px] border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] px-4 py-2.5">
              <div className="space-y-0.5">
                <p className="text-xs text-[var(--ws-text-muted)] flex items-center gap-1">
                  <Camera size={12} aria-hidden="true" />
                  PhotoBooth
                </p>
                {loading ? (
                  <span className="inline-block h-4 w-16 rounded bg-[var(--ws-soft)] animate-pulse" />
                ) : (
                  <StatusText
                    tone={entitlements?.photoBooth ? "success" : "neutral"}
                    label={entitlements?.photoBooth ? "Aktif" : "Belum Aktif"}
                  />
                )}
              </div>
              <div className="space-y-0.5 border-l border-[var(--ws-border-subtle)] pl-3">
                <p className="text-xs text-[var(--ws-text-muted)] flex items-center gap-1">
                  <MonitorPlay size={12} aria-hidden="true" />
                  PhotoWall
                </p>
                {loading ? (
                  <span className="inline-block h-4 w-16 rounded bg-[var(--ws-soft)] animate-pulse" />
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
            <div className="rounded-[12px] border border-dashed border-[var(--ws-border)] bg-[var(--ws-canvas)] p-5 space-y-3">
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-[var(--ws-text)]">
                  Tarif layanan tambahan belum diaktifkan oleh admin platform.
                </p>
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  Layanan tambahan PhotoBooth, PhotoWall, dan bundel akan dapat diaktifkan di sini
                  menggunakan KalaPoin yang sama setelah tarif resmi diaktifkan. Undangan lama
                  yang sudah memiliki akses tetap aktif tanpa pemotongan KalaPoin.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void fetchAddons(effectiveInvId)}
                  disabled={loading}
                  className="ws-btn-secondary !min-h-[40px] !px-3.5 !text-xs"
                >
                  <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
                  Muat ulang tarif
                </button>
                {onTopUpPoints ? (
                  <button
                    type="button"
                    onClick={onTopUpPoints}
                    className="ws-btn-secondary !min-h-[40px] !px-3.5 !text-xs"
                  >
                    Lihat paket top-up
                  </button>
                ) : (
                  <Link
                    href="/business/dashboard?tab=points#reseller-point-packages"
                    className="ws-btn-secondary !min-h-[40px] !px-3.5 !text-xs"
                  >
                    Lihat paket top-up
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {addons.map((addon) => {
                const alreadyActive = isAddonAlreadyActive(addon);
                const enoughPoints = availablePoints >= addon.pointCost;
                const busy = purchasingCode === addon.code;

                const compareAtKalaPoin = RESELLER_ADDON_COMPARE_AT_KALAPOIN[addon.code];
                const hasSavings =
                  typeof compareAtKalaPoin === "number" && compareAtKalaPoin > addon.pointCost;

                return (
                  <article
                    key={addon.code}
                    className="rounded-[14px] border border-[var(--ws-border-subtle)] bg-[var(--ws-canvas)] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-semibold text-[var(--ws-accent)] inline-flex items-center gap-1.5 tabular-nums">
                          <KalaPoinIcon size={14} variant="brand" aria-hidden />
                          {formatPoints(addon.pointCost)}
                        </p>
                        {hasSavings && (
                          <>
                            <span className="text-xs text-[var(--ws-text-muted)] line-through tabular-nums">
                              {formatPoints(compareAtKalaPoin)}
                            </span>
                            <span className="text-[11px] font-semibold text-[var(--status-success)] tabular-nums">
                              Hemat {formatPoints(compareAtKalaPoin - addon.pointCost)}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-[var(--ws-text)]">
                        {addon.name}
                      </h3>
                      {addon.description && (
                        <p className="text-xs text-[var(--ws-text-secondary)] leading-relaxed">
                          {addon.description}
                        </p>
                      )}
                    </div>

                    {alreadyActive ? (
                      <div className="py-2">
                        <StatusText tone="success" label="Sudah Aktif di Undangan Ini" />
                      </div>
                    ) : !enoughPoints ? (
                      <div className="space-y-2">
                        <p className="text-xs text-[var(--status-warning)] tabular-nums">
                          KalaPoin kurang {formatPoints(addon.pointCost - availablePoints)} (butuh{" "}
                          {formatPoints(addon.pointCost)}).
                        </p>
                        {isSuspended ? (
                          <button
                            type="button"
                            disabled
                            className="ws-btn-secondary w-full opacity-60"
                          >
                            Akun sedang ditangguhkan
                          </button>
                        ) : onTopUpPoints ? (
                          <button
                            type="button"
                            onClick={onTopUpPoints}
                            className="ws-btn-primary w-full"
                          >
                            <KalaPoinIcon size={15} variant="current" aria-hidden />
                            Top-up KalaPoin
                          </button>
                        ) : (
                          <Link
                            href="/business/dashboard?tab=points#reseller-point-packages"
                            className="ws-btn-primary w-full"
                          >
                            <KalaPoinIcon size={15} variant="current" aria-hidden />
                            Top-up KalaPoin
                          </Link>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={
                          isSuspended ||
                          !selectedInvitation ||
                          purchasingCode !== null ||
                          !schemaReady
                        }
                        onClick={() => setConfirmAddon(addon)}
                        className="ws-btn-primary w-full"
                      >
                        {busy
                          ? "Mengaktifkan…"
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
            ? `Saldo KalaPoin reseller Anda akan dipotong sebesar ${formatPoints(confirmAddon.pointCost)} untuk mengaktifkan ${confirmAddon.name} pada undangan "${selectedInvitation.title}". Fitur ini mengikuti masa aktif undangan dan tidak menagih ulang saat aktivasi ulang.`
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
              <dt className="text-[var(--text-tertiary)]">KalaPoin Saat Ini</dt>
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
              <dt className="text-[var(--text-tertiary)]">Sisa KalaPoin Setelahnya</dt>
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

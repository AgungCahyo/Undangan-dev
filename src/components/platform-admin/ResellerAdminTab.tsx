"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { formatIdr } from "@/src/modules/billing/packages-catalog";
import { getErrorMessage } from "@/src/lib/errors";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  LoadingRows,
  StatusText,
  type StatusTone,
} from "@/src/components/ui/primitives";
import { useToast } from "@/src/components/ui/Toast";

interface AdminApplicationRow {
  id: string;
  workspaceId: string;
  workspaceName: string;
  workspaceSlug: string;
  businessName: string;
  city: string;
  whatsapp: string;
  email: string;
  description: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  accountStatus: "active" | "suspended";
}

interface AdminResellerRow {
  workspaceId: string;
  name: string;
  slug: string;
  tenantType: "reseller" | "whitelabel";
  status: "active" | "suspended";
  city: string;
  whatsapp: string;
  email: string;
  balanceIdr: number;
  reservedIdr: number;
  availableIdr: number;
  invitationCount: number;
  publishedCount: number;
  draftCount: number;
  createdAt: string;
}

const APP_STATUS_META: Record<
  AdminApplicationRow["status"],
  { label: string; tone: StatusTone }
> = {
  pending: { label: "Menunggu Review", tone: "warning" },
  approved: { label: "Disetujui", tone: "success" },
  rejected: { label: "Ditolak", tone: "error" },
};

const ACCOUNT_STATUS_META: Record<
  AdminResellerRow["status"],
  { label: string; tone: StatusTone }
> = {
  active: { label: "Aktif", tone: "success" },
  suspended: { label: "Ditangguhkan", tone: "error" },
};

export function ResellerAdminTab() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [schemaReady, setSchemaReady] = useState(true);
  const [applications, setApplications] = useState<AdminApplicationRow[]>([]);
  const [resellers, setResellers] = useState<AdminResellerRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  // Reject form state (avoids browser prompt/alert)
  const [rejectTarget, setRejectTarget] = useState<AdminApplicationRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Manual credit top-up form state
  const [topupTarget, setTopupTarget] = useState<AdminResellerRow | null>(null);
  const [topupAmount, setTopupAmount] = useState("100000");
  const [topupRef, setTopupRef] = useState("");
  const [topupNote, setTopupNote] = useState("");

  // Confirm dialog state
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    run: () => Promise<void>;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/platform-admin/resellers", { cache: "no-store" });
      const json = (await res.json()) as {
        schemaReady?: boolean;
        applications?: AdminApplicationRow[];
        resellers?: AdminResellerRow[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Gagal memuat data reseller.");
      setSchemaReady(Boolean(json.schemaReady ?? true));
      setApplications(json.applications ?? []);
      setResellers(json.resellers ?? []);
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memuat data reseller.") });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/platform-admin/resellers", { cache: "no-store" })
      .then(async (res) => {
        const json = (await res.json()) as {
          schemaReady?: boolean;
          applications?: AdminApplicationRow[];
          resellers?: AdminResellerRow[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) throw new Error(json.error || "Gagal memuat data reseller.");
        setSchemaReady(Boolean(json.schemaReady ?? true));
        setApplications(json.applications ?? []);
        setResellers(json.resellers ?? []);
      })
      .catch((err) => {
        if (active) {
          setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memuat data reseller.") });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const callResellerAction = async (
    busyKey: string,
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    setBusyId(busyKey);
    setFeedback(null);
    try {
      const res = await fetch("/api/platform-admin/resellers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal memproses aksi reseller.");
      await loadData();
      setFeedback({ kind: "ok", text: successMsg });
      toast.success(successMsg);
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal memproses aksi reseller.") });
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    const target = rejectTarget;
    setRejectTarget(null);
    await callResellerAction(
      target.id,
      { action: "reject", applicationId: target.id, reason: rejectReason.trim() || undefined },
      `Pengajuan "${target.businessName}" ditolak.`
    );
    setRejectReason("");
  };

  const handleTopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topupTarget) return;
    const amountIdr = Math.round(Number(topupAmount));
    if (!Number.isFinite(amountIdr) || amountIdr < 25000) {
      setFeedback({ kind: "err", text: "Nominal top-up minimal Rp25.000." });
      return;
    }
    if (topupRef.trim().length < 4) {
      setFeedback({ kind: "err", text: "Nomor referensi transfer minimal 4 karakter." });
      return;
    }
    if (topupNote.trim().length < 3) {
      setFeedback({ kind: "err", text: "Catatan verifikasi wajib diisi." });
      return;
    }
    setBusyId(`topup:${topupTarget.workspaceId}`);
    setFeedback(null);
    try {
      const res = await fetch("/api/platform-admin/credits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: topupTarget.workspaceId,
          amountIdr,
          referenceId: topupRef.trim(),
          note: topupNote.trim(),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        duplicate?: boolean;
        availableIdr?: number;
      };
      if (!res.ok) throw new Error(json.error || "Gagal menambahkan kredit reseller.");
      setTopupTarget(null);
      setTopupRef("");
      setTopupNote("");
      await loadData();
      const topupMsg = json.duplicate
        ? "Referensi ini sudah pernah diproses sebelumnya (tidak ada saldo ganda)."
        : `Top-up ${formatIdr(amountIdr)} berhasil ditambahkan. Saldo tersedia: ${formatIdr(json.availableIdr ?? 0)}.`;
      setFeedback({ kind: "ok", text: topupMsg });
      toast.success(topupMsg);
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal menambahkan kredit reseller.") });
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = applications.filter((a) => a.status === "pending").length;
  const activeCount = resellers.filter((r) => r.status === "active").length;
  const suspendedCount = resellers.filter((r) => r.status === "suspended").length;

  return (
    <div className="space-y-8">
      {!schemaReady && (
        <InlineFeedback
          kind="info"
          message="Tabel pengajuan reseller (migrasi 033) belum dijalankan pada database. Jalankan migrasi 033 di Supabase SQL Editor."
        />
      )}

      {feedback && (
        <InlineFeedback
          kind={feedback.kind === "err" ? "error" : "success"}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
        <div className="grid grid-cols-3 gap-6 sm:gap-10">
          <div>
            <p className="font-body text-xs text-[var(--text-tertiary)]">Pengajuan Menunggu</p>
            <p className="font-display text-2xl tabular-nums">{pendingCount}</p>
          </div>
          <div>
            <p className="font-body text-xs text-[var(--text-tertiary)]">Reseller Aktif</p>
            <p className="font-display text-2xl tabular-nums">{activeCount}</p>
          </div>
          <div>
            <p className="font-body text-xs text-[var(--text-tertiary)]">Ditangguhkan</p>
            <p className="font-display text-2xl tabular-nums">{suspendedCount}</p>
          </div>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadData()}
          className="btn-editorial-sm inline-flex items-center gap-1.5"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          Muat Ulang Reseller
        </button>
      </div>

      {/* Section 1: Reseller Applications (Application Status: pending / approved / rejected) */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl text-[var(--text-primary)]">Pengajuan Reseller</h2>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Status pengajuan (Menunggu, Disetujui, Ditolak) terpisah dari status akun reseller (Aktif, Ditangguhkan).
          </p>
        </div>

        {loading && applications.length === 0 ? (
          <LoadingRows rows={3} />
        ) : applications.length === 0 ? (
          <EmptyState
            eyebrow="Pengajuan"
            title="Belum ada pengajuan reseller"
            description="Pengajuan baru yang dikirim pengguna dari halaman pendaftaran reseller akan muncul di sini."
          />
        ) : (
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            <table className="w-full text-left font-body text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Nama Usaha</th>
                  <th className="px-4 py-3 font-medium">Kontak & Kota</th>
                  <th className="px-4 py-3 font-medium">Status Pengajuan</th>
                  <th className="px-4 py-3 font-medium">Diajukan</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {applications.map((app) => {
                  const meta = APP_STATUS_META[app.status];
                  return (
                    <tr key={app.id} className="hover:bg-[var(--bg-secondary)]/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--text-primary)]">{app.businessName}</p>
                        {app.description && (
                          <p className="text-xs text-[var(--text-tertiary)] max-w-xs truncate">
                            {app.description}
                          </p>
                        )}
                        {app.rejectionReason && app.status === "rejected" && (
                          <p className="text-xs text-[var(--status-error)] mt-0.5">
                            Alasan: {app.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                        <p>{app.city || "—"}</p>
                        <p>{app.whatsapp || app.email || "—"}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText tone={meta.tone} label={meta.label} />
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                        {new Date(app.submittedAt).toLocaleDateString("id-ID")}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        {app.status === "pending" && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === app.id}
                              onClick={() =>
                                setConfirmState({
                                  title: `Setujui "${app.businessName}" sebagai reseller?`,
                                  description:
                                    "Workspace pemohon akan diaktifkan sebagai akun reseller dengan saldo awal Rp0.",
                                  confirmLabel: "Setujui Reseller",
                                  run: () =>
                                    callResellerAction(
                                      app.id,
                                      { action: "approve", applicationId: app.id },
                                      `"${app.businessName}" telah disetujui sebagai reseller aktif.`
                                    ),
                                })
                              }
                              className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5 text-[var(--status-success)] border-[var(--status-success-border)]"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={busyId === app.id}
                              onClick={() => {
                                setRejectTarget(app);
                                setRejectReason("");
                              }}
                              className="btn-editorial-danger !min-h-[32px] !py-1 !px-2.5"
                            >
                              Tolak
                            </button>
                          </>
                        )}
                        {app.status !== "pending" && (
                          <span className="text-xs text-[var(--text-tertiary)]">
                            {app.reviewedAt
                              ? `Ditinjau ${new Date(app.reviewedAt).toLocaleDateString("id-ID")}`
                              : "Selesai"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Reject Reason Modal Panel */}
      {rejectTarget && (
        <form
          onSubmit={handleRejectSubmit}
          className="border border-[var(--status-error-border)] bg-[var(--bg-elevated)] p-5 space-y-4"
        >
          <div className="space-y-1">
            <h3 className="font-display text-lg text-[var(--text-primary)]">
              Tolak pengajuan &ldquo;{rejectTarget.businessName}&rdquo;
            </h3>
            <p className="font-body text-xs text-[var(--text-tertiary)]">
              Pemohon dapat membaca alasan penolakan dan mengajukan ulang setelah melengkapi data.
            </p>
          </div>
          <label className="block space-y-1.5">
            <span className="font-body text-xs text-[var(--text-secondary)]">
              Alasan penolakan (opsional)
            </span>
            <textarea
              rows={2}
              maxLength={500}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: Nomor WhatsApp aktif belum dicantumkan."
              className="input-box"
            />
          </label>
          <div className="flex items-center gap-3">
            <button type="submit" disabled={busyId !== null} className="btn-editorial-danger">
              Konfirmasi Tolak
            </button>
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="btn-editorial-sm"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Section 2: Approved Reseller Accounts & Credit Management (Account Status: active / suspended) */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="font-display text-xl text-[var(--text-primary)]">
            Akun Reseller & Kredit
          </h2>
          <p className="font-body text-xs text-[var(--text-tertiary)]">
            Kelola status operasional akun reseller (Aktif / Ditangguhkan) dan tambahkan kredit manual setelah transfer terverifikasi.
          </p>
        </div>

        {resellers.length === 0 ? (
          <EmptyState
            eyebrow="Akun Reseller"
            title="Belum ada akun reseller yang disetujui"
            description="Setujui pengajuan reseller di atas untuk mulai mengelola akun dan saldo kredit."
          />
        ) : (
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
            <table className="w-full text-left font-body text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Usaha</th>
                  <th className="px-4 py-3 font-medium">Status Akun</th>
                  <th className="px-4 py-3 font-medium text-right">Saldo Tersedia</th>
                  <th className="px-4 py-3 font-medium text-right">Tertahan</th>
                  <th className="px-4 py-3 font-medium text-right">Undangan</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {resellers.map((r) => {
                  const statusMeta = ACCOUNT_STATUS_META[r.status];
                  return (
                    <tr key={r.workspaceId} className="hover:bg-[var(--bg-secondary)]/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--text-primary)]">{r.name}</p>
                        <p className="text-xs text-[var(--text-tertiary)]">
                          {r.city || r.slug} {r.whatsapp ? `· ${r.whatsapp}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusText tone={statusMeta.tone} label={statusMeta.label} />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap font-medium">
                        {formatIdr(r.availableIdr)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap text-xs text-[var(--text-tertiary)]">
                        {formatIdr(r.reservedIdr)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap text-xs text-[var(--text-secondary)]">
                        {r.publishedCount} terbit / {r.draftCount} draft
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        {r.status === "active" && (
                          <button
                            type="button"
                            onClick={() => {
                              setTopupTarget(r);
                              setTopupAmount("100000");
                              setTopupRef(`TRF-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-`);
                              setTopupNote("");
                            }}
                            className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5"
                          >
                            Tambah Kredit
                          </button>
                        )}
                        {r.status === "active" ? (
                          <button
                            type="button"
                            disabled={busyId === r.workspaceId}
                            onClick={() =>
                              setConfirmState({
                                title: `Tangguhkan akun reseller "${r.name}"?`,
                                description:
                                  "Reseller tidak akan dapat menerbitkan undangan baru maupun menerima top-up kredit hingga akun diaktifkan kembali.",
                                confirmLabel: "Tangguhkan Akun",
                                destructive: true,
                                run: () =>
                                  callResellerAction(
                                    r.workspaceId,
                                    { action: "suspend", workspaceId: r.workspaceId },
                                    `Akun reseller "${r.name}" ditangguhkan.`
                                  ),
                              })
                            }
                            className="btn-editorial-danger !min-h-[32px] !py-1 !px-2.5"
                          >
                            Tangguhkan
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === r.workspaceId}
                            onClick={() =>
                              setConfirmState({
                                title: `Aktifkan kembali "${r.name}"?`,
                                description:
                                  "Reseller dapat kembali mengakses fitur publikasi menggunakan saldo kredit yang tersedia.",
                                confirmLabel: "Aktifkan Kembali",
                                run: () =>
                                  callResellerAction(
                                    r.workspaceId,
                                    { action: "reactivate", workspaceId: r.workspaceId },
                                    `Akun reseller "${r.name}" kembali aktif.`
                                  ),
                              })
                            }
                            className="btn-editorial-sm !min-h-[32px] !py-1 !px-2.5 text-[var(--status-success)] border-[var(--status-success-border)]"
                          >
                            Aktifkan
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Manual Credit Top-Up Form */}
      {topupTarget && (
        <form
          onSubmit={handleTopupSubmit}
          className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4"
        >
          <div className="space-y-1">
            <h3 className="font-display text-lg text-[var(--text-primary)]">
              Tambah Kredit Manual — {topupTarget.name}
            </h3>
            <p className="font-body text-xs text-[var(--text-tertiary)]">
              Saldo saat ini: {formatIdr(topupTarget.availableIdr)}. Pastikan transfer reseller sudah diverifikasi sebelum menambahkan kredit.
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <label className="block space-y-1">
              <span className="font-body text-xs text-[var(--text-secondary)]">Nominal (IDR)</span>
              <input
                type="number"
                min={25000}
                max={50000000}
                step={1000}
                required
                value={topupAmount}
                onChange={(e) => setTopupAmount(e.target.value)}
                className="input-box tabular-nums"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-body text-xs text-[var(--text-secondary)]">
                Kode Referensi (Unik)
              </span>
              <input
                type="text"
                required
                minLength={4}
                maxLength={100}
                value={topupRef}
                onChange={(e) => setTopupRef(e.target.value)}
                placeholder="Mis. TRF-20261222-001"
                className="input-box font-mono text-xs"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-body text-xs text-[var(--text-secondary)]">
                Catatan Verifikasi
              </span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={400}
                value={topupNote}
                onChange={(e) => setTopupNote(e.target.value)}
                placeholder="Transfer BCA terverifikasi"
                className="input-box"
              />
            </label>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={busyId === `topup:${topupTarget.workspaceId}`}
              className="btn-editorial-filled !w-auto !px-6"
            >
              {busyId === `topup:${topupTarget.workspaceId}` ? "Memproses..." : "Simpan Top-Up"}
            </button>
            <button
              type="button"
              onClick={() => setTopupTarget(null)}
              className="btn-editorial-sm"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirmState !== null}
        title={confirmState?.title ?? ""}
        description={confirmState?.description ?? ""}
        confirmLabel={confirmState?.confirmLabel ?? "Konfirmasi"}
        destructive={confirmState?.destructive}
        busy={busyId !== null}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          const action = confirmState;
          setConfirmState(null);
          if (action) void action.run();
        }}
      />
    </div>
  );
}

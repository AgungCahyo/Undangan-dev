"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Globe } from "lucide-react";
import {
  formatIdr,
  getBillingCycleLabel,
  type EntitlementsMap,
  type PackageCatalogItem,
} from "@/src/modules/billing/packages-catalog";
import type { OrderRecord } from "@/src/modules/billing/supabase-billing";
import { getErrorMessage } from "@/src/lib/errors";
import {
  normalizeAndValidateCustomDomain,
} from "@/src/modules/billing/custom-domain";
import {
  ConfirmDialog,
  EmptyState,
  InlineFeedback,
  StatusText,
  type StatusTone,
} from "@/src/components/ui/primitives";

interface BillingClientProps {
  workspaceId: string;
  workspaceName: string;
  invitations: Array<{ id: string; title: string; slug: string }>;
  schemaReady: boolean;
  enforcementEnabled: boolean;
  packages: PackageCatalogItem[];
  entitlements: EntitlementsMap;
  entitlementsByInvitationId?: Record<string, EntitlementsMap>;
  initialOrders: OrderRecord[];
}

const ORDER_STATUS_LABELS: Record<OrderRecord["status"], string> = {
  pending: "Menunggu Verifikasi",
  paid: "Lunas",
  expired: "Kedaluwarsa",
  failed: "Gagal",
  refunded: "Dikembalikan",
};

const ORDER_STATUS_TONE: Record<OrderRecord["status"], StatusTone> = {
  pending: "warning",
  paid: "success",
  expired: "neutral",
  failed: "error",
  refunded: "info",
};

function summarizeFeatures(pkg: PackageCatalogItem): string[] {
  const f = pkg.entitlements;
  const rows: string[] = [];
  if (typeof f.maxInvitations === "number") rows.push(`Hingga ${f.maxInvitations} undangan aktif`);
  if (typeof f.maxGuests === "number") rows.push(`Kuota ${f.maxGuests.toLocaleString("id-ID")} tamu`);
  if (typeof f.maxStorageMb === "number") rows.push(`Penyimpanan ${f.maxStorageMb} MB`);
  if (f.canPublish) rows.push("Terbitkan undangan dengan tautan pribadi");
  if (f.backgroundMusic) rows.push("Musik latar (koleksi KalaNikah & unggah audio sendiri)");
  if (f.syncedLyrics) rows.push("Lirik musik tersinkron (Lyrics Rail)");
  if (f.miniGame) rows.push("Mini Game interaktif Catch the Love");
  if (f.photoBooth) rows.push("PhotoBooth untuk tamu");
  if (f.photoWall) rows.push("Layar foto langsung di lokasi acara");
  if (f.whatsappBlast) rows.push("Kirim undangan WhatsApp terjadwal");
  if (f.removeBranding) rows.push("Tanpa label KalaNikah");
  if (f.premiumTemplates) rows.push("Akses semua desain pilihan");
  if (f.customDomain) rows.push("Tautan domain pribadi");
  return rows;
}

export function BillingClient({
  workspaceId,
  workspaceName,
  invitations,
  schemaReady,
  enforcementEnabled,
  packages,
  entitlements,
  entitlementsByInvitationId,
  initialOrders,
}: BillingClientProps) {
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [selectedInvitationId, setSelectedInvitationId] = useState<string>(
    invitations[0]?.id ?? ""
  );
  const selectedInvitation = invitations.find((i) => i.id === selectedInvitationId) ?? null;
  const activeEntitlements =
    (selectedInvitationId && entitlementsByInvitationId?.[selectedInvitationId]) || entitlements;
  const [creatingCode, setCreatingCode] = useState<string | null>(null);
  const [confirmPkg, setConfirmPkg] = useState<PackageCatalogItem | null>(null);
  const [note, setNote] = useState("");
  const [domainDraft, setDomainDraft] = useState("");
  const [domainCheck, setDomainCheck] = useState<{ ok: boolean; text: string } | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const plans = packages.filter((p) => p.kind === "plan");
  const addons = packages.filter((p) => p.kind === "addon");
  const pendingOrders = orders.filter((o) => o.status === "pending");

  const handleOrder = async (pkg: PackageCatalogItem) => {
    if (pkg.priceIdr <= 0 || creatingCode) return;
    if (!selectedInvitationId) {
      setFeedback({
        kind: "err",
        text: "Buat draft undangan terlebih dahulu di Dashboard sebelum memilih paket berbayar.",
      });
      return;
    }
    setCreatingCode(pkg.code);
    setFeedback(null);

    try {
      const res = await fetch("/api/dashboard/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId,
          invitationId: selectedInvitationId,
          packageCode: pkg.code,
          paymentNote: note.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        order?: OrderRecord;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.order) {
        throw new Error(json.error || "Gagal membuat pesanan.");
      }
      setOrders((prev) => [json.order!, ...prev]);
      setNote("");
      setFeedback({
        kind: "ok",
        text: `Pesanan ${json.order.orderCode} berhasil dibuat (${formatIdr(json.order.finalAmountIdr)}). Menunggu verifikasi pembayaran.`,
      });
    } catch (err) {
      setFeedback({ kind: "err", text: getErrorMessage(err, "Gagal membuat pesanan.") });
    } finally {
      setCreatingCode(null);
    }
  };

  const handleValidateDomain = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const res = normalizeAndValidateCustomDomain(domainDraft);
    if (!res.ok) {
      setDomainCheck({ ok: false, text: res.error });
      return;
    }
    setDomainCheck({
      ok: true,
      text: `Alamat domain siap dipakai: ${res.domain}. Tim kami akan membantu langkah verifikasi saat aktivasi.`,
    });
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 font-body text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft size={14} strokeWidth={1.6} />
              Dashboard
            </Link>
            <h1 className="font-display text-xl md:text-2xl truncate text-[var(--text-primary)]">
              Paket & Tagihan
            </h1>
          </div>
          <Link
            href="/templates"
            className="whitespace-nowrap shrink-0 font-body text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
          >
            Galeri Template
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-12">
        {!schemaReady && (
          <InlineFeedback
            kind="info"
            message="Pemesanan paket sedang dalam mode pratinjau. Anda tetap dapat melihat pilihan paket yang tersedia."
          />
        )}

        {pendingOrders.length > 0 && (
          <InlineFeedback
            kind="warning"
            message={`Anda memiliki ${pendingOrders.length} pesanan yang menunggu konfirmasi pembayaran (${pendingOrders[0]!.orderCode}). Fitur paket akan langsung aktif setelah pembayaran terverifikasi.`}
          />
        )}

        {feedback && (
          <InlineFeedback
            kind={feedback.kind === "err" ? "error" : "success"}
            message={feedback.text}
            onDismiss={() => setFeedback(null)}
          />
        )}

        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <p className="eyebrow">
                {selectedInvitation ? `${workspaceName} · /i/${selectedInvitation.slug}` : workspaceName}
              </p>
              <h2 className="font-display text-2xl text-[var(--text-primary)]">
                Paket &amp; Kuota {selectedInvitation ? "Undangan Terpilih" : "Anda"}
              </h2>
            </div>
            <p className="font-body text-xs text-[var(--text-tertiary)]">
              {enforcementEnabled ? "Berlaku sesuai paket aktif per undangan" : "Masa pengenalan — fitur utama tersedia"}
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 border border-[var(--border)] bg-[var(--bg-elevated)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
            <div className="p-5 space-y-1">
              <p className="font-body text-xs text-[var(--text-tertiary)]">Batas Undangan</p>
              <p className="font-display text-3xl tabular-nums text-[var(--text-primary)]">
                {activeEntitlements.maxInvitations}
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="font-body text-xs text-[var(--text-tertiary)]">Kuota Tamu</p>
              <p className="font-display text-3xl tabular-nums text-[var(--text-primary)]">
                {activeEntitlements.maxGuests.toLocaleString("id-ID")}
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="font-body text-xs text-[var(--text-tertiary)]">Penyimpanan Media</p>
              <p className="font-display text-3xl tabular-nums text-[var(--text-primary)]">
                {activeEntitlements.maxStorageMb} MB
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="font-body text-xs text-[var(--text-tertiary)]">Publikasi Live</p>
              <p className="font-display text-2xl text-[var(--text-primary)] pt-1">
                {activeEntitlements.canPublish ? "Aktif" : "Mode Draft"}
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="font-body text-xs text-[var(--text-tertiary)]">Musik Latar</p>
              <p className="font-display text-2xl text-[var(--text-primary)] pt-1">
                {activeEntitlements.backgroundMusic ? "Aktif" : "Nonaktif"}
              </p>
            </div>
            <div className="p-5 space-y-1">
              <p className="font-body text-xs text-[var(--text-tertiary)]">Lirik &amp; Mini Game</p>
              <p className="font-display text-xl text-[var(--text-primary)] pt-1">
                {activeEntitlements.syncedLyrics || activeEntitlements.miniGame ? "Premium Aktif" : "Pratinjau"}
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl text-[var(--text-primary)]">Pilih Paket</h2>
              <p className="font-body text-sm text-[var(--text-secondary)]">
                Harga transparan dan seluruh fitur paket aktif otomatis setelah pembayaran terkonfirmasi.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <div className="w-full sm:w-64">
                <label htmlFor="billing-target-invitation" className="eyebrow block mb-1">
                  Undangan Tujuan Aktivasi
                </label>
                {invitations.length > 0 ? (
                  <select
                    id="billing-target-invitation"
                    value={selectedInvitationId}
                    onChange={(e) => setSelectedInvitationId(e.target.value)}
                    className="input-editorial"
                  >
                    {invitations.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.title} (/i/{inv.slug})
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="font-body text-xs text-[var(--text-tertiary)] pt-2">
                    Belum ada undangan aktif.{" "}
                    <Link href="/dashboard" className="underline text-[var(--accent)]">
                      Buat draft dulu
                    </Link>
                  </p>
                )}
              </div>
              <div className="w-full sm:w-64">
                <label htmlFor="billing-payment-note" className="eyebrow block mb-1">
                  Catatan Pembayaran (Opsional)
                </label>
                <input
                  id="billing-payment-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Nama pengirim / referensi transfer"
                  className="input-editorial"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {plans.map((pkg) => (
              <article
                key={pkg.code}
                className={`border p-6 flex flex-col justify-between gap-6 ${
                  pkg.isFeatured
                    ? "border-[var(--text-primary)] bg-[var(--bg-elevated)]"
                    : "border-[var(--border)] bg-[var(--bg-primary)]"
                }`}
              >
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-2xl text-[var(--text-primary)]">
                        {pkg.name}
                      </h3>
                      {pkg.isFeatured && (
                        <span className="font-body text-xs text-[var(--accent)]">Populer</span>
                      )}
                    </div>
                    <p className="font-body text-sm text-[var(--text-secondary)]">{pkg.tagline}</p>
                  </div>

                  <div className="border-y border-[var(--border-subtle)] py-4">
                    <p className="font-display text-3xl tabular-nums text-[var(--text-primary)]">
                      {formatIdr(pkg.priceIdr)}
                    </p>
                    <p className="font-body text-xs text-[var(--text-tertiary)] mt-1">
                      {pkg.priceIdr > 0 ? getBillingCycleLabel(pkg.billingCycle) : "Tanpa biaya"}
                    </p>
                  </div>

                  <ul className="space-y-2">
                    {summarizeFeatures(pkg).map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 font-body text-sm text-[var(--text-secondary)]"
                      >
                        <Check size={14} className="mt-1 shrink-0 text-[var(--accent)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {pkg.priceIdr > 0 ? (
                  <button
                    type="button"
                    disabled={creatingCode !== null || !schemaReady}
                    onClick={() => setConfirmPkg(pkg)}
                    className={
                      pkg.isFeatured
                        ? "btn-editorial-filled whitespace-nowrap"
                        : "btn-editorial whitespace-nowrap"
                    }
                  >
                    {creatingCode === pkg.code ? "Membuat Pesanan..." : `Pesan ${pkg.name}`}
                  </button>
                ) : (
                  <p className="font-body text-xs text-[var(--text-tertiary)] py-2">
                    Paket bawaan saat akun dibuat
                  </p>
                )}
              </article>
            ))}
          </div>

          {addons.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2 pt-2">
              {addons.map((addon) => (
                <div
                  key={addon.code}
                  className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-md">
                    <h3 className="font-display text-xl text-[var(--text-primary)]">
                      {addon.name}
                    </h3>
                    <p className="font-body text-sm text-[var(--text-secondary)]">{addon.tagline}</p>
                    <p className="font-body text-xs tabular-nums text-[var(--text-tertiary)]">
                      {formatIdr(addon.priceIdr)} · {getBillingCycleLabel(addon.billingCycle)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={creatingCode !== null || !schemaReady}
                    onClick={() => setConfirmPkg(addon)}
                    className="btn-editorial-sm shrink-0"
                  >
                    {creatingCode === addon.code ? "Memproses..." : "Tambah Add-on"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <h2 className="font-display text-2xl text-[var(--text-primary)]">Riwayat Pesanan</h2>
            {orders.length === 0 ? (
              <EmptyState
                eyebrow="Riwayat Kosong"
                title="Belum ada pesanan"
                description="Pilih paket atau add-on di atas untuk membuat pesanan. Pesanan baru akan berstatus Menunggu Verifikasi hingga pembayaran terkonfirmasi."
              />
            ) : (
              <div className="border border-[var(--border)] bg-[var(--bg-elevated)] overflow-x-auto">
                <table className="w-full text-left font-body text-sm">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Kode Pesanan</th>
                      <th className="px-4 py-3 font-medium">Paket</th>
                      <th className="px-4 py-3 font-medium text-right">Total</th>
                      <th className="px-4 py-3 font-medium">Status Pembayaran</th>
                      <th className="px-4 py-3 font-medium text-right">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-[var(--bg-secondary)]/50">
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                          {order.orderCode}
                        </td>
                        <td className="px-4 py-3 text-[var(--text-primary)] whitespace-nowrap">
                          {order.packageName}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                          {formatIdr(order.finalAmountIdr)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <StatusText
                            tone={ORDER_STATUS_TONE[order.status]}
                            label={ORDER_STATUS_LABELS[order.status]}
                          />
                        </td>
                        <td className="px-4 py-3 text-right text-xs tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                          {new Date(order.createdAt).toLocaleDateString("id-ID")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <aside className="border border-[var(--border)] bg-[var(--bg-elevated)] p-6 space-y-4 h-fit">
            <div className="flex items-center gap-2">
              <Globe size={15} className="text-[var(--accent)]" />
              <h3 className="font-display text-xl text-[var(--text-primary)]">
                Periksa Domain Pribadi
              </h3>
            </div>
            <p className="font-body text-xs text-[var(--text-secondary)]">
              Cek apakah alamat domain pribadi Anda siap dipakai untuk undangan ini.
            </p>
            <form onSubmit={handleValidateDomain} className="space-y-3">
              <input
                type="text"
                value={domainDraft}
                onChange={(e) => setDomainDraft(e.target.value)}
                placeholder="mis. nadia-dimas.id"
                className="input-editorial"
              />
              <button type="submit" className="btn-editorial whitespace-nowrap">
                Periksa Format Domain
              </button>
            </form>
            {domainCheck && (
              <p
                className={`font-body text-xs ${
                  domainCheck.ok ? "text-emerald-800" : "text-red-700"
                }`}
              >
                {domainCheck.text}
              </p>
            )}
          </aside>
        </section>
      </main>

      <ConfirmDialog
        open={confirmPkg !== null}
        title={confirmPkg ? `Buat pesanan ${confirmPkg.name}?` : "Buat pesanan?"}
        description={
          confirmPkg
            ? `Total tagihan: ${formatIdr(confirmPkg.priceIdr)} (${getBillingCycleLabel(
                confirmPkg.billingCycle
              )}). Pesanan akan tercatat dengan status Menunggu Verifikasi — hak akses fitur hanya aktif setelah pembayaran terverifikasi.`
            : ""
        }
        confirmLabel="Ya, Buat Pesanan"
        cancelLabel="Batal"
        busy={confirmPkg !== null && creatingCode === confirmPkg.code}
        onCancel={() => setConfirmPkg(null)}
        onConfirm={() => {
          const target = confirmPkg;
          setConfirmPkg(null);
          if (target) void handleOrder(target);
        }}
      />
    </div>
  );
}

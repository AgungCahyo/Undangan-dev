"use client";

import { useMemo, useState } from "react";

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Interactive illustrative margin simulator for prospective resellers.
 * Explicitly labeled as an example simulation because wholesale reseller terms
 * remain open business decisions (OD-04 / OD-05).
 */
export function MarginSimulatorClient() {
  const [sellPrice, setSellPrice] = useState(350000);
  const [platformCost, setPlatformCost] = useState(150000);
  const [monthlyOrders, setMonthlyOrders] = useState(10);

  const summary = useMemo(() => {
    const cleanSell = Math.max(0, Number.isFinite(sellPrice) ? sellPrice : 0);
    const cleanCost = Math.max(0, Number.isFinite(platformCost) ? platformCost : 0);
    const cleanOrders = Math.max(1, Math.min(500, Number.isFinite(monthlyOrders) ? monthlyOrders : 1));
    const marginPerOrder = cleanSell - cleanCost;
    const marginPct = cleanSell > 0 ? Math.round((marginPerOrder / cleanSell) * 1000) / 10 : 0;
    return {
      marginPerOrder,
      marginPct,
      totalRevenue: cleanSell * cleanOrders,
      totalCost: cleanCost * cleanOrders,
      totalMargin: marginPerOrder * cleanOrders,
    };
  }, [sellPrice, platformCost, monthlyOrders]);

  return (
    <div className="border border-[var(--border)] bg-[var(--bg-elevated)] rounded-[var(--radius-surface)]">
      <div className="border-b border-[var(--border-subtle)] px-6 py-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-body text-xs font-medium text-[var(--accent-text)]">
            Simulasi Contoh
          </p>
          <h3 className="font-display text-2xl font-light text-[var(--text-primary)]">
            Kalkulator Ilustrasi Margin
          </h3>
        </div>
        <span className="font-body text-xs text-[var(--text-tertiary)]">
          Bukan tarif final
        </span>
      </div>

      <div className="grid md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
        <div className="md:col-span-7 p-6 space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="sim-sell-price"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Contoh Harga Jual ke Klien (Rp)
            </label>
            <input
              id="sim-sell-price"
              type="number"
              min={0}
              step={10000}
              value={sellPrice}
              onChange={(e) => setSellPrice(Number(e.target.value))}
              className="w-full min-h-[44px] sm:min-h-0 border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body !text-base sm:!text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="sim-platform-cost"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Contoh Biaya Platform / Publikasi (Rp)
            </label>
            <input
              id="sim-platform-cost"
              type="number"
              min={0}
              step={10000}
              value={platformCost}
              onChange={(e) => setPlatformCost(Number(e.target.value))}
              className="w-full min-h-[44px] sm:min-h-0 border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body !text-base sm:!text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="sim-orders"
                className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
              >
                Estimasi Pesanan per Bulan
              </label>
              <span className="font-body text-sm font-medium text-[var(--text-primary)] tabular-nums">
                {monthlyOrders} undangan
              </span>
            </div>
            <input
              id="sim-orders"
              type="range"
              min={1}
              max={60}
              value={monthlyOrders}
              onChange={(e) => setMonthlyOrders(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>
        </div>

        <div className="md:col-span-5 p-6 bg-[var(--bg-primary)]/50 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="border-b border-[var(--border-subtle)] pb-3">
              <p className="font-body text-xs uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
                Selisih per Undangan
              </p>
              <p
                className={`font-display text-3xl font-light tabular-nums ${
                  summary.marginPerOrder < 0 ? "text-red-700" : "text-[var(--text-primary)]"
                }`}
              >
                {formatRupiah(summary.marginPerOrder)}
              </p>
              <p className="font-body text-xs text-[var(--text-secondary)]">
                Margin kotor ilustratif {summary.marginPct}%
              </p>
            </div>

            <dl className="space-y-2.5 font-body text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--text-secondary)]">Omzet Klien</dt>
                <dd className="text-[var(--text-primary)] tabular-nums">
                  {formatRupiah(summary.totalRevenue)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[var(--text-secondary)]">Estimasi Biaya Platform</dt>
                <dd className="text-[var(--text-primary)] tabular-nums">
                  {formatRupiah(summary.totalCost)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 pt-2 border-t border-[var(--border-subtle)] font-medium">
                <dt className="text-[var(--text-primary)]">Estimasi Margin Bulanan</dt>
                <dd
                  className={`tabular-nums ${
                    summary.totalMargin < 0 ? "text-red-700" : "text-[var(--text-primary)]"
                  }`}
                >
                  {formatRupiah(summary.totalMargin)}
                </dd>
              </div>
            </dl>
          </div>

          <p className="font-body text-xs text-[var(--text-tertiary)] leading-relaxed">
            Angka di atas hanya contoh perhitungan bebas. Skema harga grosir, komisi, dan
            ketentuan penagihan reseller resmi belum ditetapkan secara final.
          </p>
        </div>
      </div>
    </div>
  );
}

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
 * Interactive margin simulator for prospective resellers based on OD-05
 * prepaid credit pricing (Basic Rp25.000 / Premium Rp45.000; recommended
 * resale prices are non-binding).
 */
export function MarginSimulatorClient() {
  const [sellPrice, setSellPrice] = useState(49000);
  const [platformCost, setPlatformCost] = useState(25000);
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
    <div className="border border-[var(--border)] bg-[var(--bg-elevated)]">
      <div className="border-b border-[var(--border-subtle)] px-6 py-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-body text-[11px] tracking-[0.16em] uppercase text-[var(--accent)]">
            Skema Kredit Prabayar
          </p>
          <h3 className="font-display text-2xl font-light text-[var(--text-primary)]">
            Kalkulator Margin Reseller
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSellPrice(49000);
              setPlatformCost(25000);
            }}
            className="border border-[var(--border)] px-2.5 py-1 font-body text-[10px] tracking-[0.12em] uppercase text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)] transition-colors"
          >
            Preset Basic
          </button>
          <button
            type="button"
            onClick={() => {
              setSellPrice(89000);
              setPlatformCost(45000);
            }}
            className="border border-[var(--border)] px-2.5 py-1 font-body text-[10px] tracking-[0.12em] uppercase text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:text-[var(--text-primary)] transition-colors"
          >
            Preset Premium
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
        <div className="md:col-span-7 p-6 space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="sim-sell-price"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Harga Jual ke Klien (Rp — bebas ditentukan mitra)
            </label>
            <input
              id="sim-sell-price"
              type="number"
              min={0}
              step={1000}
              value={sellPrice}
              onChange={(e) => setSellPrice(Number(e.target.value))}
              className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="sim-platform-cost"
              className="block font-body text-xs uppercase tracking-[0.12em] text-[var(--text-secondary)]"
            >
              Biaya Kredit Platform / Publikasi (Rp)
            </label>
            <input
              id="sim-platform-cost"
              type="number"
              min={0}
              step={1000}
              value={platformCost}
              onChange={(e) => setPlatformCost(Number(e.target.value))}
              className="w-full border border-[var(--border)] bg-[var(--bg-primary)] px-3.5 py-2.5 font-body text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--text-primary)]"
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
              <p className="font-body text-[11px] uppercase tracking-[0.12em] text-[var(--text-tertiary)]">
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
            Biaya kredit prabayar standar: Basic Rp25.000 &amp; Premium Rp45.000 per publikasi
            (tanpa biaya bulanan). Harga jual rekomendasi Rp49.000 / Rp89.000 tidak mengikat.
          </p>
        </div>
      </div>
    </div>
  );
}

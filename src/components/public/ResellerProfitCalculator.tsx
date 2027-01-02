"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { KalaPoinIcon } from "@/src/components/brand/KalaPoinIcon";
import { RESELLER_POINT_POLICY } from "@/src/modules/billing/packages-catalog";

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function ResellerProfitCalculator() {
  const [clientsPerMonth, setClientsPerMonth] = useState(12);
  const [sellPrice, setSellPrice] = useState(149000);

  // Effective cost per KalaPoin: Rp800 at Agency top-up (Rp1.000.000 -> 1.250 KalaPoin), Rp1.000 at starter top-up
  const totalPointsNeeded = clientsPerMonth * RESELLER_POINT_POLICY.pointsPerPublish;
  const effectivePointCost = totalPointsNeeded >= 300 ? 800 : 1000;
  const costPerInvitation = RESELLER_POINT_POLICY.pointsPerPublish * effectivePointCost;
  const monthlyRevenue = clientsPerMonth * sellPrice;
  const monthlyCost = clientsPerMonth * costPerInvitation;
  const monthlyProfit = Math.max(0, monthlyRevenue - monthlyCost);

  return (
    <div className="rounded-[20px] bg-[#fffdf9] text-[#1e1512] border border-[#dfcfba] p-6 sm:p-8 kn-print-shadow space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#dfcfba] pb-4">
        <div className="space-y-1">
          <p className="ed-kicker text-[#8c5a2b]">Simulasi Usaha Reseller</p>
          <h3 className="font-display text-2xl sm:text-3xl leading-tight">
            Hitung potensi margin bulanan Anda
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c1f24] tabular-nums">
          <KalaPoinIcon size={18} variant="brand" aria-hidden />
          {RESELLER_POINT_POLICY.pointsPerPublish} poin / undangan
        </span>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <label className="space-y-2.5 block">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-[#1e1512]">Jumlah klien / bulan</span>
            <span className="font-display text-2xl text-[#5c1f24] tabular-nums">
              {clientsPerMonth}
            </span>
          </div>
          <input
            type="range"
            min={2}
            max={60}
            step={1}
            value={clientsPerMonth}
            onChange={(e) => setClientsPerMonth(Number(e.target.value))}
            className="w-full accent-[#5c1f24] h-2 cursor-pointer"
          />
          <span className="flex justify-between text-xs text-[#6e5e54] tabular-nums">
            <span>2 klien</span>
            <span>60 klien</span>
          </span>
        </label>

        <label className="space-y-2.5 block">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-[#1e1512]">Harga jual ke klien</span>
            <span className="font-display text-2xl text-[#5c1f24] tabular-nums">
              {formatRupiah(sellPrice)}
            </span>
          </div>
          <input
            type="range"
            min={75000}
            max={350000}
            step={5000}
            value={sellPrice}
            onChange={(e) => setSellPrice(Number(e.target.value))}
            className="w-full accent-[#5c1f24] h-2 cursor-pointer"
          />
          <span className="flex justify-between text-xs text-[#6e5e54] tabular-nums">
            <span>Rp75 rb</span>
            <span>Rp350 rb</span>
          </span>
        </label>
      </div>

      <div className="rounded-[14px] bg-[#193229] text-[#f6f0e4] p-5 sm:p-6 grid gap-5 sm:grid-cols-3 items-center">
        <div>
          <p className="text-xs text-[#c2d0c7]">Kebutuhan KalaPoin</p>
          <p className="font-display text-2xl sm:text-3xl tabular-nums mt-0.5">
            {totalPointsNeeded.toLocaleString("id-ID")} poin
          </p>
          <p className="text-xs text-[#d4a54a] mt-0.5 tabular-nums">
            Modal {formatRupiah(costPerInvitation)}/undangan
          </p>
        </div>
        <div className="sm:border-l sm:border-white/15 sm:pl-5">
          <p className="text-xs text-[#c2d0c7]">Omzet klien</p>
          <p className="font-display text-2xl sm:text-3xl tabular-nums mt-0.5">
            {formatRupiah(monthlyRevenue)}
          </p>
          <p className="text-xs text-[#c2d0c7] mt-0.5 tabular-nums">
            Biaya poin {formatRupiah(monthlyCost)}
          </p>
        </div>
        <div className="sm:border-l sm:border-white/15 sm:pl-5">
          <p className="text-xs text-[#e8c67c]">Estimasi keuntungan</p>
          <p className="font-display text-3xl sm:text-4xl text-[#f9e7bd] tabular-nums leading-tight mt-0.5">
            {formatRupiah(monthlyProfit)}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-xs text-[#6e5e54] leading-relaxed">
          Simulasi memakai tarif {effectivePointCost === 800 ? "bonus agensi (Rp800/poin)" : "dasar (Rp1.000/poin)"}. Anda bebas menentukan harga jual dan layanan ke klien.
        </p>
        <Link href="/business/onboarding" className="ed-btn-primary shrink-0">
          Mulai Jadi Reseller
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

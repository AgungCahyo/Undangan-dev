import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Lock } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";
import { formatIdr, RESELLER_CREDIT_PRICING } from "@/src/modules/billing/packages-catalog";

export const metadata: Metadata = {
  title: `Program Reseller — ${BRAND_META_SUFFIX}`,
  description: `Ajukan akun reseller ${BRAND_NAME} untuk membuat dan mengelola undangan pernikahan digital klien dengan sistem kredit prabayar yang sederhana.`,
};

export default function BusinessLandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <PublicHeader active="business" />

      <main>
        {/* Hero */}
        <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-24 grid gap-10 md:grid-cols-12 items-end">
            <div className="md:col-span-8 space-y-5">
              <p className="font-body text-xs tracking-[0.2em] uppercase text-[var(--accent)]">
                Program Reseller {BRAND_NAME}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-light leading-[1.08] tracking-tight text-[var(--text-primary)]">
                Buat dan terbitkan undangan klien dengan biaya platform tetap.
              </h1>
              <p className="font-body text-base md:text-lg text-[var(--text-secondary)] leading-relaxed max-w-[60ch]">
                Susun draft undangan secara gratis, gunakan kredit prabayar hanya saat undangan
                diterbitkan, dan tentukan sendiri harga jual kepada pelanggan Anda. Seluruh
                pengajuan reseller ditinjau terlebih dahulu oleh admin platform.
              </p>
            </div>
            <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3 md:items-end">
              <Link
                href="/business/onboarding"
                className="btn-editorial-filled inline-flex items-center justify-center gap-2 !w-auto !py-3 !px-7 whitespace-nowrap"
              >
                Ajukan Jadi Reseller
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link
                href="/business/dashboard"
                className="btn-editorial-sm inline-flex items-center justify-center min-h-[42px] !px-6 whitespace-nowrap"
              >
                Dashboard Reseller
              </Link>
            </div>
          </div>
        </section>

        {/* Transparent Platform Cost */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
              Biaya Platform Reseller
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
              Bayar per publikasi, tanpa langganan bulanan.
            </h2>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Pelanggan membayar langsung kepada Anda. {BRAND_NAME} hanya mengenakan biaya
              penggunaan platform melalui kredit prabayar ketika undangan berhasil diterbitkan.
            </p>
          </div>

          <div className="grid md:grid-cols-2 border border-[var(--border)] bg-[var(--bg-elevated)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
            <article className="p-8 space-y-5">
              <p className="font-body text-[11px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                Basic Reseller
              </p>
              <p className="font-display text-4xl font-light tabular-nums text-[var(--text-primary)]">
                {formatIdr(RESELLER_CREDIT_PRICING.basic.platformCostIdr)}
                <span className="font-body text-sm text-[var(--text-tertiary)]"> / publikasi</span>
              </p>
              <ul className="space-y-2 font-body text-sm text-[var(--text-secondary)]">
                {[
                  "Pembuatan & pengeditan draft gratis",
                  "Kredit hanya dipotong saat publikasi berhasil",
                  "Tautan isi data sementara untuk klien (gratis)",
                  "Jumlah tamu tidak dibatasi",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check size={15} className="text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="p-8 space-y-5">
              <p className="font-body text-[11px] uppercase tracking-[0.16em] text-[var(--accent)]">
                Premium Reseller
              </p>
              <p className="font-display text-4xl font-light tabular-nums text-[var(--text-primary)]">
                {formatIdr(RESELLER_CREDIT_PRICING.premium.platformCostIdr)}
                <span className="font-body text-sm text-[var(--text-tertiary)]"> / publikasi</span>
              </p>
              <ul className="space-y-2 font-body text-sm text-[var(--text-secondary)]">
                {[
                  "Semua cakupan paket Basic reseller",
                  "Akses fitur & template Premium",
                  "Kredit hanya dipotong saat publikasi berhasil",
                  "Jumlah tamu tidak dibatasi",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check size={15} className="text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-16 grid sm:grid-cols-3 gap-8">
            <div className="space-y-2">
              <p className="font-body text-xs uppercase tracking-[0.16em] text-[var(--accent)]">1. Pengajuan</p>
              <h3 className="font-display text-xl font-light text-[var(--text-primary)]">
                Ajukan &amp; Tunggu Persetujuan
              </h3>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Kirim profil usaha singkat Anda. Admin {BRAND_NAME} akan meninjau dan menyetujui
                pengajuan sebelum fitur reseller aktif.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-body text-xs uppercase tracking-[0.16em] text-[var(--accent)]">2. Kredit Prabayar</p>
              <h3 className="font-display text-xl font-light text-[var(--text-primary)]">
                Top-Up Manual Terverifikasi
              </h3>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Setelah akun aktif, saldo kredit ditambahkan oleh admin berdasarkan transfer yang
                terverifikasi dan tercatat rapi di riwayat mutasi.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-body text-xs uppercase tracking-[0.16em] text-[var(--accent)] flex items-center gap-1.5">
                <Lock size={12} aria-hidden="true" /> 3. Isolasi Aman
              </p>
              <h3 className="font-display text-xl font-light text-[var(--text-primary)]">
                Tautan Isi Data Klien Gratis
              </h3>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Bagikan tautan sementara agar pasangan dapat melengkapi teks atau foto draft tanpa
                melihat informasi kredit maupun biaya platform.
              </p>
            </div>
          </div>
        </section>

        {/* Simple FAQ */}
        <section className="bg-[var(--bg-elevated)]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 md:py-20 space-y-8">
            <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
              Pertanyaan Umum
            </h2>
            <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
              {[
                {
                  q: "Apakah pengajuan reseller langsung aktif?",
                  a: "Tidak. Setiap pengajuan wajib ditinjau dan disetujui terlebih dahulu oleh pemilik platform.",
                },
                {
                  q: "Apakah ada komisi atau pemotongan dari harga jual ke klien?",
                  a: "Tidak ada. Anda bebas menentukan harga jual sendiri, dan pelanggan membayar langsung kepada Anda.",
                },
                {
                  q: "Apakah membuat draft memotong kredit?",
                  a: "Tidak. Pembuatan dan pengeditan draft gratis. Kredit prabayar hanya dipotong ketika undangan berhasil diterbitkan.",
                },
              ].map((item) => (
                <details key={item.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-body text-sm sm:text-base font-medium text-[var(--text-primary)]">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="text-lg font-light text-[var(--text-tertiary)] group-open:rotate-45 transition-transform"
                    >
                      +
                    </span>
                  </summary>
                  <p className="pt-3 font-body text-sm text-[var(--text-secondary)] leading-relaxed max-w-[66ch]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>

            <div className="pt-4">
              <Link
                href="/business/onboarding"
                className="btn-editorial-filled inline-flex items-center gap-2 !w-auto !py-3 !px-6"
              >
                Ajukan Jadi Reseller
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

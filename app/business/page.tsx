import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Lock } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";
import { RESELLER_POINT_POLICY } from "@/src/modules/billing/packages-catalog";

export const metadata: Metadata = {
  title: `Program Reseller — ${BRAND_META_SUFFIX}`,
  description: `Aktifkan akun reseller ${BRAND_NAME} secara mandiri dengan paket poin prabayar untuk membuat, menerbitkan, dan mengelola undangan pernikahan digital klien.`,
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
                Sistem poin prabayar untuk menerbitkan undangan klien.
              </h1>
              <p className="font-body text-base md:text-lg text-[var(--text-secondary)] leading-relaxed max-w-[60ch]">
                Susun draft undangan secara gratis dengan seluruh pilihan template dan fitur
                standar terbuka. Gunakan 1 poin hanya saat menerbitkan atau mengaktifkan ulang
                undangan untuk masa aktif {RESELLER_POINT_POLICY.publicationMonths} bulan, dan
                tentukan sendiri harga jual kepada pelanggan Anda.
              </p>
            </div>
            <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3 md:items-end">
              <Link
                href="/business/onboarding"
                className="btn-editorial-filled inline-flex items-center justify-center gap-2 !w-auto !py-3 !px-7 whitespace-nowrap"
              >
                Aktifkan Reseller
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

        {/* Prepaid Points Policy */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
              Sistem Poin Reseller
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
              Satu poin per publikasi atau aktivasi ulang, tanpa pembedaan paket.
            </h2>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Pelanggan membayar langsung kepada Anda. {BRAND_NAME} hanya memotong saldo poin
              ketika undangan diterbitkan pertama kali atau diaktifkan kembali setelah masa aktif{" "}
              {RESELLER_POINT_POLICY.publicationMonths} bulan berakhir.
            </p>
          </div>

          <div className="grid md:grid-cols-2 border border-[var(--border)] bg-[var(--bg-elevated)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
            <article className="p-8 space-y-5">
              <p className="font-body text-[11px] uppercase tracking-[0.16em] text-[var(--accent)]">
                Publikasi &amp; Aktivasi Ulang
              </p>
              <p className="font-display text-4xl font-light tabular-nums text-[var(--text-primary)]">
                {RESELLER_POINT_POLICY.pointsPerPublish} Poin
                <span className="font-body text-sm text-[var(--text-tertiary)]">
                  {" "}
                  / {RESELLER_POINT_POLICY.publicationMonths} bulan masa aktif
                </span>
              </p>
              <ul className="space-y-2 font-body text-sm text-[var(--text-secondary)]">
                {[
                  "1 poin = 1 kali publikasi atau 1 kali aktivasi ulang undangan",
                  `Masa aktif penuh ${RESELLER_POINT_POLICY.publicationMonths} bulan sejak aktivasi berhasil`,
                  "Semua template dan fitur standar terbuka (musik, lirik, mini game)",
                  "PhotoBooth & PhotoWall tersedia sebagai layanan tambahan opsional dari saldo poin yang sama",
                  "Tidak ada pemotongan poin otomatis saat masa aktif berakhir",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check size={15} className="text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="p-8 space-y-5">
              <p className="font-body text-[11px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]">
                Gratis Tanpa Batas di Dashboard
              </p>
              <p className="font-display text-4xl font-light text-[var(--text-primary)]">
                0 Poin
                <span className="font-body text-sm text-[var(--text-tertiary)]">
                  {" "}
                  untuk draft, pratinjau &amp; edit
                </span>
              </p>
              <ul className="space-y-2 font-body text-sm text-[var(--text-secondary)]">
                {[
                  "Membuat dan mengedit draft undangan klien tanpa memotong poin",
                  "Bebas ganti template, ubah foto, musik, maupun mini game selama aktif",
                  "Tautan isi data sementara untuk pasangan klien (gratis & aman)",
                  "Data tamu, RSVP, ucapan, dan tautan undangan tetap tersimpan bila ingin diaktifkan kembali",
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
              <p className="font-body text-xs uppercase tracking-[0.16em] text-[var(--accent)]">1. Pilih Paket</p>
              <h3 className="font-display text-xl font-light text-[var(--text-primary)]">
                Pilih Paket Poin &amp; Bayar
              </h3>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Aktifkan akses reseller langsung dari dashboard Anda dengan memilih paket poin
                prabayar dan menyelesaikan pembayaran secara aman.
              </p>
            </div>
            <div className="space-y-2">
              <p className="font-body text-xs uppercase tracking-[0.16em] text-[var(--accent)]">2. Aktif Otomatis</p>
              <h3 className="font-display text-xl font-light text-[var(--text-primary)]">
                Langsung Masuk Dashboard Reseller
              </h3>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                Begitu pembayaran terverifikasi, dashboard reseller langsung aktif beserta saldo
                poin sesuai paket. Pembelian berikutnya otomatis menambah saldo Anda.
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
                melihat informasi saldo poin maupun biaya platform.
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
                  q: "Apakah saya perlu menunggu persetujuan admin untuk menjadi reseller?",
                  a: "Tidak perlu. Pilih paket poin reseller dan selesaikan pembayaran melalui halaman Aktivasi Reseller. Setelah pembayaran terverifikasi, akses reseller dan saldo poin langsung aktif otomatis.",
                },
                {
                  q: "Apakah membuat atau mengedit draft memotong poin?",
                  a: "Tidak. Membuat draft, mencoba template, mengisi data, pratinjau, maupun memperbarui konten undangan yang masih aktif sepenuhnya gratis.",
                },
                {
                  q: "Apa yang terjadi setelah masa aktif 6 bulan berakhir?",
                  a: "Tautan publik undangan otomatis berhenti tampil bagi tamu tanpa memotong poin secara otomatis. Data undangan, tamu, RSVP, dan ucapan tetap aman di dashboard dan dapat diaktifkan ulang kapan saja dengan 1 poin untuk 6 bulan berikutnya.",
                },
                {
                  q: "Apakah ada komisi atau pemotongan dari harga jual ke klien?",
                  a: "Tidak ada. Anda bebas menentukan harga jual sendiri, dan pelanggan membayar langsung kepada Anda.",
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
                Aktifkan Reseller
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

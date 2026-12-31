import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Lock } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";
import { RESELLER_POINT_POLICY } from "@/src/modules/billing/packages-catalog";

const businessTitle = `Program Reseller — ${BRAND_META_SUFFIX}`;
const businessDescription = `Aktifkan akun reseller ${BRAND_NAME} secara mandiri dengan paket poin prabayar untuk membuat, menerbitkan, dan mengelola undangan pernikahan digital klien.`;

export const metadata: Metadata = {
  title: businessTitle,
  description: businessDescription,
  alternates: {
    canonical: "/business",
  },
  openGraph: {
    title: businessTitle,
    description: businessDescription,
    url: "/business",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: businessTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: businessTitle,
    description: businessDescription,
    images: ["/twitter-image"],
  },
};

export default function BusinessLandingPage() {
  return (
    <div className="kn-workspace min-h-screen bg-[var(--ws-canvas)] text-[var(--ws-text)] flex flex-col">
      <PublicHeader active="business" />

      <main className="flex-1">
        {/* Warm Espresso Hero */}
        <section className="bg-[var(--surface-ink)] text-[var(--surface-ink-fg)] border-b border-[var(--surface-ink-border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 grid gap-10 md:grid-cols-12 items-end">
            <div className="md:col-span-8 space-y-4">
              <p className="text-xs font-medium text-[var(--accent-muted)]">
                Program Reseller {BRAND_NAME}
              </p>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold leading-[1.1] tracking-[-0.025em] text-[var(--surface-ink-fg)]">
                Sistem poin prabayar untuk menerbitkan undangan klien.
              </h1>
              <p className="text-base text-[var(--surface-ink-muted)] leading-relaxed max-w-[60ch]">
                Susun draft undangan secara gratis dengan seluruh pilihan desain dan fitur standar
                terbuka. Gunakan 1 poin hanya saat menerbitkan atau mengaktifkan ulang undangan
                untuk masa aktif {RESELLER_POINT_POLICY.publicationMonths} bulan, dan tentukan
                sendiri harga jual kepada pelanggan Anda.
              </p>
            </div>
            <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3 md:items-end">
              <Link
                href="/business/onboarding"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-[11px] bg-[var(--surface-ink-fg)] text-[var(--surface-ink)] text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                Aktifkan Reseller
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link
                href="/business/dashboard"
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-[11px] border border-[var(--surface-ink-border)] text-[var(--surface-ink-fg)] text-sm font-medium hover:border-[var(--surface-ink-muted)] transition-colors whitespace-nowrap"
              >
                Dashboard Reseller
              </Link>
            </div>
          </div>
        </section>

        {/* Prepaid Points Cards */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 space-y-8">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-medium text-[var(--accent-text)]">
              Sistem Poin Reseller
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-[var(--ws-text)] leading-tight">
              Satu poin per publikasi atau aktivasi ulang, tanpa pembedaan paket.
            </h2>
            <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
              Pelanggan membayar langsung kepada Anda. {BRAND_NAME} hanya memotong saldo poin
              ketika undangan diterbitkan pertama kali atau diaktifkan kembali setelah masa aktif{" "}
              {RESELLER_POINT_POLICY.publicationMonths} bulan berakhir.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <article className="ws-card p-6 sm:p-8 space-y-5 border-[var(--ws-primary)]/25">
              <p className="text-xs font-medium text-[var(--accent-text)]">
                Publikasi &amp; Aktivasi Ulang
              </p>
              <p className="text-4xl sm:text-5xl font-semibold tracking-[-0.025em] tabular-nums text-[var(--ws-text)] leading-none">
                {RESELLER_POINT_POLICY.pointsPerPublish} Poin
                <span className="block sm:inline text-sm font-normal text-[var(--ws-text-muted)] sm:ml-2 mt-2 sm:mt-0">
                  / {RESELLER_POINT_POLICY.publicationMonths} bulan masa aktif
                </span>
              </p>
              <ul className="space-y-3 text-sm text-[var(--ws-text-secondary)]">
                {[
                  "1 poin = 1 kali publikasi atau 1 kali aktivasi ulang undangan",
                  `Masa aktif penuh ${RESELLER_POINT_POLICY.publicationMonths} bulan sejak aktivasi berhasil`,
                  "Semua desain dan fitur standar terbuka (musik, lirik, mini game)",
                  "PhotoBooth & PhotoWall tersedia sebagai layanan tambahan opsional dari saldo poin yang sama",
                  "Tidak ada pemotongan poin otomatis saat masa aktif berakhir",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check size={15} className="text-[var(--ws-accent)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="ws-card-soft p-6 sm:p-8 space-y-5">
              <p className="text-xs font-medium text-[var(--ws-text-muted)]">
                Gratis Tanpa Batas di Dashboard
              </p>
              <p className="text-4xl sm:text-5xl font-semibold tracking-[-0.025em] text-[var(--ws-text)] leading-none tabular-nums">
                0 Poin
                <span className="block sm:inline text-sm font-normal text-[var(--ws-text-muted)] sm:ml-2 mt-2 sm:mt-0">
                  untuk draft, pratinjau &amp; edit
                </span>
              </p>
              <ul className="space-y-3 text-sm text-[var(--ws-text-secondary)]">
                {[
                  "Membuat dan mengedit draft undangan klien tanpa memotong poin",
                  "Bebas ganti desain, ubah foto, musik, maupun mini game selama aktif",
                  "Tautan isi data sementara untuk pasangan klien (gratis & aman)",
                  "Data tamu, RSVP, ucapan, dan tautan undangan tetap tersimpan bila ingin diaktifkan kembali",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check size={15} className="text-[var(--ws-accent)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* Soft surface workflow band */}
        <section className="border-y border-[var(--ws-border-subtle)] bg-[var(--ws-soft)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 grid sm:grid-cols-3 gap-5">
            <div className="ws-card p-6 space-y-2.5">
              <p className="text-xs font-semibold text-[var(--accent-text)] tabular-nums">Langkah 01</p>
              <h3 className="text-lg font-semibold text-[var(--ws-text)]">
                Pilih Paket Poin &amp; Bayar
              </h3>
              <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                Aktifkan akses reseller langsung dari dashboard Anda dengan memilih paket poin
                prabayar dan menyelesaikan pembayaran secara aman.
              </p>
            </div>
            <div className="ws-card p-6 space-y-2.5">
              <p className="text-xs font-semibold text-[var(--accent-text)] tabular-nums">Langkah 02</p>
              <h3 className="text-lg font-semibold text-[var(--ws-text)]">
                Langsung Masuk Dashboard Reseller
              </h3>
              <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                Begitu pembayaran terverifikasi, dashboard reseller langsung aktif beserta saldo
                poin sesuai paket. Pembelian berikutnya otomatis menambah saldo Anda.
              </p>
            </div>
            <div className="ws-card p-6 space-y-2.5">
              <p className="text-xs font-semibold text-[var(--accent-text)] inline-flex items-center gap-1.5 tabular-nums">
                <Lock size={12} aria-hidden="true" /> Langkah 03
              </p>
              <h3 className="text-lg font-semibold text-[var(--ws-text)]">
                Tautan Isi Data Klien Gratis
              </h3>
              <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                Bagikan tautan sementara agar pasangan dapat melengkapi teks atau foto draft tanpa
                melihat informasi saldo poin maupun biaya platform.
              </p>
            </div>
          </div>
        </section>

        {/* Rounded FAQ Card */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 py-14 md:py-20 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--accent-text)]">
              Tanya Jawab
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--ws-text)]">
              Pertanyaan Umum
            </h2>
          </div>
          <div className="ws-card overflow-hidden divide-y divide-[var(--ws-border-subtle)]">
            {[
              {
                q: "Apakah saya perlu menunggu persetujuan admin untuk menjadi reseller?",
                a: "Tidak perlu. Pilih paket poin reseller dan selesaikan pembayaran melalui halaman Aktivasi Reseller. Setelah pembayaran terverifikasi, akses reseller dan saldo poin langsung aktif otomatis.",
              },
              {
                q: "Apakah membuat atau mengedit draft memotong poin?",
                a: "Tidak. Membuat draft, mencoba desain, mengisi data, pratinjau, maupun memperbarui konten undangan yang masih aktif sepenuhnya gratis.",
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
              <details key={item.q} className="group px-5 sm:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 min-h-[56px] text-sm sm:text-base font-medium text-[var(--ws-text)] hover:text-[var(--accent-text)] transition-colors">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="text-xl font-light text-[var(--ws-text-muted)] group-open:rotate-45 transition-transform shrink-0"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-5 text-sm text-[var(--ws-text-secondary)] leading-relaxed max-w-[66ch]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>

          <div className="pt-4 flex flex-wrap items-center gap-3">
            <Link
              href="/business/onboarding"
              className="ws-btn-primary min-h-[46px] px-6 whitespace-nowrap"
            >
              Aktifkan Reseller
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <Link
              href="/templates"
              className="ws-btn-secondary min-h-[46px] px-5 whitespace-nowrap"
            >
              Lihat Koleksi Desain
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

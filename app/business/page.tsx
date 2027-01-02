import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Lock } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { FaqAccordion } from "@/src/components/public/FaqAccordion";
import { ResellerProfitCalculator } from "@/src/components/public/ResellerProfitCalculator";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";
import { KalaPoinIcon } from "@/src/components/brand/KalaPoinIcon";
import { RESELLER_POINT_POLICY } from "@/src/modules/billing/packages-catalog";
import { formatPoints } from "@/src/modules/reseller/point-helpers";

const businessTitle = `Program Reseller | ${BRAND_META_SUFFIX}`;
const businessDescription = `Aktifkan akun reseller ${BRAND_NAME} secara mandiri dengan KalaPoin prabayar dan bonus top-up untuk membuat, menerbitkan, dan mengelola undangan pernikahan digital klien.`;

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

const RESELLER_FAQ = [
  {
    q: "Apakah saya perlu menunggu persetujuan admin untuk menjadi reseller?",
    a: "Tidak perlu. Pilih paket top-up KalaPoin reseller dan selesaikan pembayaran melalui halaman Aktivasi Reseller. Setelah pembayaran terverifikasi, akses reseller dan KalaPoin langsung aktif otomatis.",
  },
  {
    q: "Apakah membuat atau mengedit draft memotong KalaPoin?",
    a: "Tidak. Membuat draft, mencoba desain, mengisi data, pratinjau, maupun memperbarui konten undangan yang masih aktif sepenuhnya gratis.",
  },
  {
    q: "Apa yang terjadi setelah masa aktif 6 bulan berakhir?",
    a: `Tautan publik undangan otomatis berhenti tampil bagi tamu tanpa memotong KalaPoin secara otomatis. Data undangan, tamu, RSVP, dan ucapan tetap aman di dashboard dan dapat diaktifkan ulang kapan saja dengan ${formatPoints(RESELLER_POINT_POLICY.pointsPerReactivation)} untuk 6 bulan berikutnya.`,
  },
  {
    q: "Apakah KalaPoin memiliki masa kedaluwarsa?",
    a: "Tidak. KalaPoin hasil top-up maupun bonusnya tetap tersimpan di akun Anda dan dapat digunakan kapan pun untuk publikasi, perpanjangan, atau add-on PhotoBooth/PhotoWall.",
  },
] as const;

export default function BusinessLandingPage() {
  return (
    <div className="kn-editorial kn-paper-grain min-h-screen bg-[var(--ed-canvas)] text-[var(--ed-ink)] flex flex-col">
      <PublicHeader active="business" />

      <main className="flex-1 overflow-x-clip">
        {/* Executive Espresso & Marigold Atelier Hero */}
        <section className="relative bg-[#1a1210] kn-paper-grain-dark text-[#f9f2e7] overflow-hidden">
          <div className="ed-container py-14 md:py-24 grid gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#e8c67c]">
                Program Mitra Reseller &amp; WO
              </p>
              <h1
                className="font-display leading-[1.04] tracking-[-0.028em] text-[#fdf8f1]"
                style={{ fontSize: "clamp(2.35rem, 4.8vw, 4.1rem)" }}
              >
                Kelola puluhan klien dengan modal{" "}
                <em className="italic font-normal text-[#f2d28b]">fleksibel</em> KalaPoin.
              </h1>
              <p className="text-[15px] sm:text-base text-[#d2c1af] leading-relaxed max-w-[54ch]">
                Susun draft undangan secara gratis dengan seluruh 15 desain terbuka. Top-up mulai
                Rp100.000 (tidak pernah hangus), bayar{" "}
                {formatPoints(RESELLER_POINT_POLICY.pointsPerPublish)} per publikasi untuk masa
                aktif {RESELLER_POINT_POLICY.publicationMonths} bulan, dan tentukan sendiri harga
                jual kepada klien Anda.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <Link
                  href="/business/onboarding"
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-full bg-[#f2d28b] text-[#1a1210] text-sm font-semibold hover:bg-[#f7e2b2] transition-colors whitespace-nowrap"
                >
                  Aktifkan Reseller
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link
                  href="/business/dashboard"
                  className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-full border border-[#4a372f] text-[#f9f2e7] text-sm font-medium hover:border-[#c7b6a4] transition-colors whitespace-nowrap"
                >
                  Buka Dashboard Reseller
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[20px] bg-[#261b17] border border-[#433028] p-6 sm:p-7 space-y-5 kn-print-shadow">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#e8c67c]">
                    Ringkasan Tarif Mitra
                  </p>
                  <KalaPoinIcon size={28} variant="brand" aria-hidden />
                </div>
                <dl className="divide-y divide-[#3a2a24] border-y border-[#3a2a24] text-sm">
                  <div className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="text-[#c7b6a4]">Publikasi baru</dt>
                    <dd className="font-display text-2xl text-[#fdf8f1] tabular-nums">
                      {formatPoints(RESELLER_POINT_POLICY.pointsPerPublish)}
                    </dd>
                  </div>
                  <div className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="text-[#c7b6a4]">Masa aktif per publikasi</dt>
                    <dd className="font-medium text-[#fdf8f1] tabular-nums">
                      {RESELLER_POINT_POLICY.publicationMonths} bulan
                    </dd>
                  </div>
                  <div className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="text-[#c7b6a4]">Modal efektif agensi</dt>
                    <dd className="font-medium text-[#f2d28b] tabular-nums">Mulai Rp20.000</dd>
                  </div>
                  <div className="py-3.5 flex items-baseline justify-between gap-4">
                    <dt className="text-[#c7b6a4]">Draft &amp; tautan klien</dt>
                    <dd className="font-medium text-[#fdf8f1]">Gratis</dd>
                  </div>
                </dl>
                <p className="text-xs text-[#b5a390] leading-relaxed">
                  Tautan isi data klien menyembunyikan informasi biaya platform dan saldo KalaPoin
                  Anda sepenuhnya.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Profit Margin Calculator */}
        <section className="ed-container -mt-8 md:-mt-12 relative z-10 pb-14 md:pb-20">
          <ResellerProfitCalculator />
        </section>

        {/* KalaPoin vs Free Draft Comparison Cards */}
        <section className="ed-container pb-16 md:pb-24 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="ed-kicker text-[var(--ed-primary)]">Transparan Sejak Awal</p>
            <h2 className="font-display text-3xl sm:text-4xl leading-[1.08] text-[var(--ed-ink)]">
              Bayar hanya saat undangan klien diterbitkan.
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <article className="rounded-[20px] bg-[#fffdf9] border border-[var(--ed-rule)] p-6 sm:p-8 space-y-6 kn-print-shadow">
              <div className="space-y-2">
                <p className="ed-kicker text-[var(--ed-primary)]">Publikasi &amp; Perpanjangan</p>
                <p className="font-display text-4xl sm:text-5xl tabular-nums text-[var(--ed-ink)] leading-none flex items-center gap-3">
                  <KalaPoinIcon size={34} variant="brand" aria-hidden />
                  <span>{formatPoints(RESELLER_POINT_POLICY.pointsPerPublish)}</span>
                </p>
                <p className="text-xs text-[var(--ed-ink-muted)]">
                  per undangan · aktif {RESELLER_POINT_POLICY.publicationMonths} bulan
                </p>
              </div>
              <ul className="space-y-3 text-sm text-[var(--ed-ink-soft)] border-t border-[var(--ed-rule)] pt-5">
                {[
                  `Publikasi baru ${formatPoints(RESELLER_POINT_POLICY.pointsPerPublish)} · Perpanjangan ${formatPoints(RESELLER_POINT_POLICY.pointsPerReactivation)}`,
                  "Top-up mulai Rp100.000 (100 poin) hingga Rp1.000.000 (1.250 poin)",
                  "Add-on PhotoBooth 29 poin · PhotoWall 19 poin · Bundel 39 poin",
                  "Semua 15 desain & fitur standar terbuka (musik, lirik, mini game)",
                  "Tidak ada pemotongan otomatis saat masa aktif berakhir",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check
                      size={16}
                      className="text-[var(--ed-forest)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-[20px] bg-[var(--ed-linen)] border border-[var(--ed-rule)] p-6 sm:p-8 space-y-6">
              <div className="space-y-2">
                <p className="ed-kicker text-[var(--ed-forest)]">Gratis di Dashboard</p>
                <p className="font-display text-4xl sm:text-5xl text-[var(--ed-ink)] leading-none tabular-nums">
                  Rp0
                </p>
                <p className="text-xs text-[var(--ed-ink-muted)]">
                  untuk draft, pratinjau &amp; tautan klien
                </p>
              </div>
              <ul className="space-y-3 text-sm text-[var(--ed-ink-soft)] border-t border-[var(--ed-rule-strong)] pt-5">
                {[
                  "Membuat dan mengedit draft undangan klien tanpa memotong poin",
                  "Bebas ganti desain, ubah foto, musik, maupun mini game",
                  "Tautan isi data sementara agar klien melengkapi detail sendiri",
                  "Data tamu, RSVP, ucapan, dan tautan tetap tersimpan aman",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check
                      size={16}
                      className="text-[var(--ed-primary)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* Three-step Forest Accent Band */}
        <section className="bg-[var(--ed-forest)] kn-paper-grain-dark text-[#f6f0e4]">
          <div className="ed-container py-14 md:py-20 space-y-10">
            <div className="max-w-xl space-y-2">
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#e8c67c]">
                Cara Bergabung
              </p>
              <h2 className="font-display text-3xl sm:text-4xl text-[#fdf8f1]">
                Aktif otomatis dalam hitungan menit.
              </h2>
            </div>

            <ol className="grid sm:grid-cols-3 gap-6">
              {[
                {
                  num: "01.",
                  title: "Pilih Paket Top-up",
                  desc: "Aktifkan akses reseller langsung dari dashboard mulai Rp100.000 dengan pembayaran aman melalui Midtrans.",
                  icon: null,
                },
                {
                  num: "02.",
                  title: "KalaPoin Masuk Otomatis",
                  desc: "Begitu pembayaran terverifikasi, saldo KalaPoin dan bonusnya langsung aktif tanpa masa kedaluwarsa.",
                  icon: null,
                },
                {
                  num: "03.",
                  title: "Tautan Isi Data Klien",
                  desc: "Bagikan tautan sementara agar pasangan melengkapi teks dan foto tanpa melihat biaya platform Anda.",
                  icon: Lock,
                },
              ].map((s) => (
                <li
                  key={s.num}
                  className="rounded-[18px] bg-[#244538] border border-white/10 p-6 space-y-3"
                >
                  <p className="font-display italic text-4xl text-[#f2d28b] leading-none tabular-nums inline-flex items-center gap-2">
                    <span>{s.num}</span>
                    {s.icon ? <s.icon size={16} aria-hidden="true" /> : null}
                  </p>
                  <h3 className="font-display text-2xl text-[#fdf8f1]">{s.title}</h3>
                  <p className="text-sm text-[#c2d0c7] leading-relaxed">{s.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Animated Editorial FAQ */}
        <section className="ed-container py-16 md:py-24 grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4 space-y-2.5">
            <p className="ed-kicker text-[var(--ed-primary)]">Tanya Jawab</p>
            <h2 className="font-display text-3xl sm:text-4xl leading-[1.08] text-[var(--ed-ink)]">
              Pertanyaan Umum Reseller
            </h2>
            <p className="text-sm text-[var(--ed-ink-soft)] leading-relaxed">
              Semua aturan saldo, perpanjangan, dan privasi klien dijelaskan terbuka sejak awal.
            </p>
          </div>
          <div className="lg:col-span-8 space-y-8">
            <FaqAccordion items={RESELLER_FAQ} variant="editorial" />
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link href="/business/onboarding" className="ed-btn-primary px-7">
                Aktifkan Reseller
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <Link href="/templates" className="ed-btn-link">
                Lihat Koleksi Desain
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

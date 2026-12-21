import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";
import { listActivePackages } from "@/src/modules/billing/supabase-billing";
import { formatIdr, getBillingCycleLabel } from "@/src/modules/billing/packages-catalog";
import { themes } from "@/src/data/theme";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: BRAND_META_SUFFIX,
  description: `Buat, sesuaikan secara visual, kelola tamu, RSVP, ucapan, PhotoBooth, dan terbitkan undangan pernikahan digital bersama ${BRAND_NAME}.`,
};

const CAPABILITIES = [
  {
    number: "01.",
    title: "Visual Studio untuk Desain Undangan",
    description:
      "Atur urutan bagian, tipografi, tema warna, foto sampul, profil mempelai, dan jadwal acara melalui editor visual dengan pratinjau langsung, undo/redo, serta penyimpanan draft otomatis.",
    span: "md:col-span-7",
    meta: "Draft terpisah dari versi publik",
  },
  {
    number: "02.",
    title: "Tamu Pribadi & QR Check-in",
    description:
      "Buat tautan khusus untuk setiap tamu lengkap dengan kategori, pihak keluarga, catatan personal, dan token QR unik agar penyambutan di lokasi lebih tertib.",
    span: "md:col-span-5",
    meta: "Tautan personal · Kategori · QR unik",
  },
  {
    number: "03.",
    title: "RSVP, Ucapan & Moderasi",
    description:
      "Pantau konfirmasi kehadiran, jumlah tamu, dan doa restu secara terpusat. Sematkan ucapan pilihan dan sembunyikan kiriman yang tidak sesuai sebelum tampil di undangan.",
    span: "md:col-span-5",
    meta: "Rekap kehadiran real-time",
  },
  {
    number: "04.",
    title: "PhotoBooth & PhotoWall Hari Acara",
    description:
      "Ajak tamu mengabadikan momen langsung dari ponsel mereka tanpa instal aplikasi. Foto yang terkurasi dapat ditayangkan di layar PhotoWall venue saat resepsi berlangsung.",
    span: "md:col-span-7",
    meta: "Galeri langsung · Moderasi foto",
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: "01.",
    title: "Pilih Template",
    description: "Telusuri koleksi desain editorial, botanical, minimalis, hingga klasik dan lihat pratinjaunya.",
  },
  {
    step: "02.",
    title: "Sesuaikan di Visual Studio",
    description: "Lengkapi data mempelai, acara, galeri foto, dan kisah Anda dengan simpan otomatis sebagai draft.",
  },
  {
    step: "03.",
    title: "Kelola Tamu & Paket",
    description: "Susun daftar tamu, kategori, RSVP, dan pilih paket publikasi yang sesuai saat undangan siap.",
  },
  {
    step: "04.",
    title: "Cek Kesiapan & Terbitkan",
    description: "Pastikan seluruh checklist publikasi terpenuhi, lalu terbitkan ke tautan publik /i/slug Anda.",
  },
] as const;

export default async function KalaNikahHomePage() {
  const { packages } = await listActivePackages(false);
  const plans = packages.filter((p) => p.kind === "plan");

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <PublicHeader active="home" />

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-6 py-12 md:py-20">
          <div className="grid gap-10 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
                Platform Undangan Pernikahan Digital
              </p>
              <h1
                className="font-display font-light tracking-tight leading-[1.08] text-[var(--text-primary)] max-w-2xl"
                style={{
                  fontSize: "clamp(2.25rem, 4.2vw, 3.75rem)",
                  textWrap: "balance",
                }}
              >
                Rancang, kelola tamu, dan terbitkan undangan pernikahan dalam satu ruang kerja.
              </h1>
              <p className="font-body text-base text-[var(--text-secondary)] leading-relaxed max-w-[60ch]">
                {BRAND_NAME} membantu pasangan menyiapkan undangan digital yang rapi sejak tahap
                draft hingga hari resepsi—lengkap dengan editor visual, tautan tamu personal, RSVP,
                moderasi ucapan, serta PhotoBooth.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-4 sm:gap-6">
                <Link
                  href="/login?next=%2Fdashboard"
                  className="btn-editorial-filled inline-flex items-center gap-2 whitespace-nowrap shrink-0 !w-auto !py-3 !px-6"
                >
                  Buat Undangan Gratis
                  <ArrowRight size={15} strokeWidth={1.6} />
                </Link>
                <Link
                  href="/templates"
                  className="btn-editorial-sm min-h-[46px] !px-5 whitespace-nowrap shrink-0"
                >
                  Lihat Template
                </Link>
                <Link
                  href="/i/nadia-dimas"
                  className="font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap shrink-0 transition-colors"
                >
                  Lihat Contoh Undangan
                </Link>
              </div>
              <p className="pt-4 border-t border-[var(--border-subtle)] font-body text-xs text-[var(--text-tertiary)] max-w-lg">
                Mulai menyusun draft tanpa biaya · Draft tersimpan terpisah dari tautan publik ·
                Verifikasi pembayaran sebelum aktivasi fitur berbayar
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-full min-h-[360px] lg:min-h-[480px] overflow-hidden border border-[var(--border)] bg-[var(--bg-secondary)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/gallery-0.jpg"
                  alt="Contoh tampilan editorial undangan pernikahan digital KalaNikah"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-6 text-white">
                  <p className="font-body text-xs tracking-[0.16em] uppercase opacity-85">
                    Contoh Publik · Botanical Sage
                  </p>
                  <p className="font-display italic text-3xl leading-tight mt-1">
                    Nadia & Dimas
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-body">
                    <Link
                      href="/i/nadia-dimas"
                      className="underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
                    >
                      Buka Nadia & Dimas
                    </Link>
                    <span aria-hidden="true" className="opacity-50">
                      ·
                    </span>
                    <Link
                      href="/agung-tika"
                      className="underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
                    >
                      Buka Agung & Tika
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Template Discovery */}
        <section
          id="templates"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
        >
          <div className="max-w-6xl mx-auto px-6 py-16 md:py-20 space-y-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
                  Koleksi Template
                </p>
                <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                  Enam desain siap pakai yang dapat Anda sesuaikan.
                </h2>
              </div>
              <Link
                href="/templates"
                className="font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap shrink-0"
              >
                Jelajahi Semua Template
              </Link>
            </div>

            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {TEMPLATE_CATALOG.map((item) => {
                const palette = themes[item.theme];
                return (
                  <article
                    key={item.slug}
                    className="group border border-[var(--border)] bg-[var(--bg-primary)] flex flex-col justify-between"
                  >
                    <div>
                      <div
                        className="relative aspect-[4/3] overflow-hidden border-b border-[var(--border-subtle)]"
                        style={{ backgroundColor: palette.bgSecondary }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.previewImage}
                          alt={`Pratinjau template ${item.label}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-end p-5 text-white">
                          <p className="font-display italic text-2xl leading-tight">
                            {item.document.couple.displayPair}
                          </p>
                          <p className="font-body text-xs opacity-85 mt-0.5">
                            {item.document.wedding.displayDate}
                          </p>
                        </div>
                      </div>

                      <div className="p-5 space-y-2">
                        <p className="font-body text-xs text-[var(--text-tertiary)] capitalize">
                          {item.category} · Tema {item.theme}
                        </p>
                        <h3 className="font-display text-2xl text-[var(--text-primary)]">
                          {item.label}
                        </h3>
                        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
                      <Link
                        href={`/templates/${item.slug}`}
                        className="font-body text-xs uppercase tracking-[0.14em] text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap"
                      >
                        Pratinjau
                      </Link>
                      <Link
                        href={`/login?next=${encodeURIComponent(`/dashboard?template=${item.slug}`)}`}
                        className="font-body text-xs uppercase tracking-[0.14em] text-[var(--accent)] hover:underline whitespace-nowrap"
                      >
                        Gunakan Template
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section id="fitur" className="max-w-6xl mx-auto px-6 py-16 md:py-20 space-y-10">
          <div className="max-w-xl space-y-2">
            <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
              Fitur Utama
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
              Terpisah rapi antara desain, operasional tamu, dan tagihan.
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-12">
            {CAPABILITIES.map((cap) => (
              <article
                key={cap.number}
                className={`${cap.span} border border-[var(--border)] bg-[var(--bg-elevated)] p-6 md:p-8 flex flex-col justify-between gap-6`}
              >
                <div className="space-y-3">
                  <p className="font-display text-lg text-[var(--accent)] tabular-nums">
                    {cap.number}
                  </p>
                  <h3 className="font-display text-2xl md:text-3xl font-light text-[var(--text-primary)] leading-snug">
                    {cap.title}
                  </h3>
                  <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed max-w-[60ch]">
                    {cap.description}
                  </p>
                </div>
                <p className="font-body text-xs text-[var(--text-tertiary)] border-t border-[var(--border-subtle)] pt-4">
                  {cap.meta}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          <div className="max-w-6xl mx-auto px-6 py-16 md:py-20 space-y-10">
            <div className="max-w-xl space-y-2">
              <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
                Alur Kerja
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Dari pilihan desain hingga tautan siap dibagikan.
              </h2>
            </div>

            <ol className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
              {WORKFLOW_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="border-t border-[var(--border)] pt-5 space-y-2"
                >
                  <p className="font-display text-xl text-[var(--accent)] tabular-nums">
                    {item.step}
                  </p>
                  <h3 className="font-display text-2xl text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Pricing Preview */}
        <section className="max-w-6xl mx-auto px-6 py-16 md:py-20 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
                Paket & Harga
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Susun draft gratis, pilih paket saat siap terbit.
              </h2>
            </div>
            <Link
              href="/pricing"
              className="font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap shrink-0"
            >
              Bandingkan Semua Fitur & Add-on
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {plans.map((pkg) => {
              const isFree = pkg.priceIdr <= 0;
              return (
                <article
                  key={pkg.code}
                  className={`border bg-[var(--bg-elevated)] p-6 flex flex-col justify-between gap-6 ${
                    pkg.isFeatured ? "border-[var(--text-primary)]" : "border-[var(--border)]"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-2xl text-[var(--text-primary)]">
                        {pkg.name}
                      </h3>
                      {pkg.isFeatured && (
                        <span className="font-body text-xs text-[var(--accent)] whitespace-nowrap">
                          Populer
                        </span>
                      )}
                    </div>
                    <p className="font-display text-4xl text-[var(--text-primary)] tabular-nums">
                      {formatIdr(pkg.priceIdr)}
                    </p>
                    <p className="font-body text-xs text-[var(--text-tertiary)]">
                      {isFree ? "Tanpa batas waktu menyusun draft" : getBillingCycleLabel(pkg.billingCycle)}
                    </p>
                    <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed pt-2 border-t border-[var(--border-subtle)]">
                      {pkg.tagline}
                    </p>
                    <p className="font-body text-xs text-[var(--text-tertiary)] tabular-nums">
                      {pkg.entitlements.maxInvitations ?? 1} undangan ·{" "}
                      {pkg.entitlements.maxGuests ?? 25} tamu ·{" "}
                      {pkg.entitlements.maxStorageMb ?? 25} MB media
                    </p>
                  </div>

                  <Link
                    href={isFree ? "/templates" : "/login?next=%2Fdashboard%2Fbilling"}
                    className={`${
                      pkg.isFeatured ? "btn-editorial-filled" : "btn-editorial"
                    } inline-flex items-center justify-center gap-2 whitespace-nowrap`}
                  >
                    {isFree ? "Mulai Draft Gratis" : `Pilih ${pkg.name}`}
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
        >
          <div className="max-w-4xl mx-auto px-6 py-16 md:py-20 space-y-8">
            <div className="space-y-2 max-w-xl">
              <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
                Pertanyaan Umum
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Hal yang sering ditanyakan sebelum mulai.
              </h2>
            </div>

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--bg-elevated)]">
              {[
                {
                  q: "Apakah saya harus langsung membayar untuk mencoba?",
                  a: "Tidak. Anda dapat memilih template, membuat akun, menyusun draft lengkap di Visual Studio, dan mencoba pratinjau desktop maupun seluler secara gratis tanpa batas waktu.",
                },
                {
                  q: "Apa bedanya perubahan Draft dan versi Publik?",
                  a: "Setiap suntingan di Visual Studio tersimpan otomatis sebagai draft. Tautan publik (/i/slug) yang dibuka tamu tidak akan berubah sampai Anda memeriksa checklist kesiapan dan menekan tombol Publikasikan.",
                },
                {
                  q: "Kapan fitur berbayar aktif setelah saya memesan paket?",
                  a: "Status pesanan, pembayaran, dan hak akses tercatat terpisah. Fitur berbayar hanya diaktifkan setelah pembayaran benar-benar terverifikasi oleh sistem pembayaran atau administrator platform.",
                },
                {
                  q: "Bagaimana cara mengirim undangan khusus untuk setiap tamu?",
                  a: "Di menu Kelola Tamu, Anda dapat membuat tautan personal per tamu lengkap dengan nama, kategori, pihak keluarga, catatan pribadi, serta pesan WhatsApp siap kirim beserta kode QR unik.",
                },
                {
                  q: "Apakah PhotoBooth dan PhotoWall wajib dipasang di laptop?",
                  a: "Tidak. Tamu cukup membuka tautan atau memindai QR PhotoBooth langsung dari peramban ponsel. Foto yang Anda setujui di halaman moderasi dapat langsung tampil pada layar PhotoWall acara.",
                },
                {
                  q: "Apakah saya bisa menambahkan musik latar, lirik tersinkron, dan Mini Game?",
                  a: "Bisa. Musik latar dari koleksi KalaNikah maupun unggahan audio pribadi tersedia gratis untuk semua paket. Lirik tersinkron dan Mini Game Catch the Love merupakan fitur Premium yang bebas diuji di pratinjau; jika paket berakhir, musik latar tetap terpasang dan konfigurasi Anda tetap tersimpan utuh.",
                },
                {
                  q: "Apakah saya bisa mengubah template setelah membuat undangan?",
                  a: "Bisa. Anda dapat menyesuaikan tema warna, tipografi, urutan bagian, foto sampul, dan isi konten kapan saja melalui Visual Studio tanpa kehilangan daftar tamu maupun RSVP.",
                },
              ].map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-body text-sm sm:text-base font-medium text-[var(--text-primary)] hover:bg-[var(--bg-primary)]/60 transition-colors">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="font-body text-lg font-light text-[var(--text-tertiary)] shrink-0 transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="px-5 pb-5 font-body text-sm text-[var(--text-secondary)] leading-relaxed max-w-[68ch]">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Partner / Reseller Teaser */}
        <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          <div className="max-w-6xl mx-auto px-6 py-14 md:py-16 grid gap-8 md:grid-cols-12 items-center">
            <div className="md:col-span-8 space-y-2.5">
              <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
                Untuk Bisnis &amp; Kreator
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-light text-[var(--text-primary)]">
                Kelola banyak undangan klien di atas engine yang sama.
              </h2>
              <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed max-w-[65ch]">
                Satu akun {BRAND_NAME} sudah mendukung pengelolaan beberapa undangan dengan
                isolasi data per undangan. Jalur kemitraan Reseller dan White Label dengan identitas
                merek serta domain khusus sedang disiapkan secara bertahap.
              </p>
            </div>
            <div className="md:col-span-4 flex flex-wrap md:justify-end gap-3">
              <Link
                href="/pricing"
                className="btn-editorial-sm min-h-[42px] !px-5 whitespace-nowrap"
              >
                Lihat Paket Saat Ini
              </Link>
              <Link
                href="#faq"
                className="font-body text-xs uppercase tracking-[0.14em] text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] px-2 py-3 whitespace-nowrap"
              >
                Baca FAQ
              </Link>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="max-w-6xl mx-auto px-6 py-16 md:py-20 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Siapkan undangan pernikahan Anda hari ini.
              </h2>
              <p className="font-body text-sm md:text-base text-[var(--text-secondary)]">
                Daftar akun, pilih template favorit, dan susun draft lengkap sebelum memilih paket
                publikasi.
              </p>
            </div>
            <Link
              href="/login?next=%2Fdashboard"
              className="btn-editorial-filled inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 !w-auto !py-3 !px-7"
            >
              Mulai Buat Undangan
              <ArrowRight size={15} strokeWidth={1.6} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-primary)]">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-wrap items-center justify-between gap-6 font-body text-xs text-[var(--text-tertiary)]">
          <span>{BRAND_NAME} — Platform Undangan Pernikahan Digital</span>
          <nav aria-label="Tautan footer" className="flex flex-wrap items-center gap-5">
            <Link href="/templates" className="hover:text-[var(--text-primary)]">
              Template
            </Link>
            <Link href="/pricing" className="hover:text-[var(--text-primary)]">
              Harga
            </Link>
            <Link href="/i/nadia-dimas" className="hover:text-[var(--text-primary)]">
              Contoh
            </Link>
            <Link href="/agung-tika" className="hover:text-[var(--text-primary)]">
              Agung & Tika
            </Link>
            <Link href="/dashboard" className="hover:text-[var(--text-primary)]">
              Dashboard
            </Link>
            <Link href="/login" className="hover:text-[var(--text-primary)]">
              Masuk
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";
import { listActivePackages } from "@/src/modules/billing/supabase-billing";
import { formatIdr, getBillingCycleLabel } from "@/src/modules/billing/packages-catalog";
import { themes } from "@/src/data/theme";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { BRAND_META_SUFFIX, BRAND_NAME } from "@/src/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: BRAND_META_SUFFIX,
  description: `Buat undangan pernikahan digital yang cantik dalam hitungan menit, kelola daftar tamu dan RSVP, lalu bagikan lewat WhatsApp bersama ${BRAND_NAME}.`,
};

const WORKFLOW_STEPS = [
  {
    step: "01.",
    title: "Pilih Desain",
    description:
      "Jelajahi koleksi desain yang sesuai suasana pernikahan Anda dan lihat contoh langsungnya.",
  },
  {
    step: "02.",
    title: "Isi Cerita & Foto",
    description:
      "Lengkapi nama mempelai, jadwal acara, galeri foto, dan lagu favorit. Semua tersimpan otomatis.",
  },
  {
    step: "03.",
    title: "Terbitkan & Bagikan",
    description:
      "Periksa tampilan akhirnya, lunasi saat siap tayang (aktif 12 bulan), lalu kirim tautan personal via WhatsApp.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Apakah saya harus langsung membayar untuk mencoba?",
    a: "Tidak. Anda bisa memilih desain, mengisi seluruh data, menambahkan foto, dan melihat hasilnya gratis. Anda hanya membayar saat undangan siap ditayangkan ke tamu.",
  },
  {
    q: "Apakah tamu bisa melihat sebelum saya selesai mengedit?",
    a: "Tidak. Perubahan Anda tersimpan otomatis secara pribadi dan belum terlihat oleh tamu sampai Anda menekan tombol Tayangkan.",
  },
  {
    q: "Bagaimana cara mengirim undangan dengan nama setiap tamu?",
    a: "Di menu Tamu & RSVP, Anda bisa membuat link khusus untuk tiap tamu lengkap dengan pesan WhatsApp siap kirim.",
  },
  {
    q: "Apakah saya bisa mengganti desain atau lagu nanti?",
    a: "Bisa. Anda bebas mengganti tema warna, lagu, dan foto kapan saja tanpa kehilangan data acara maupun daftar tamu.",
  },
] as const;

export default async function KalaNikahHomePage() {
  const { packages } = await listActivePackages(false);
  const plans = packages.filter((p) => p.kind === "plan");
  const featuredTemplates = TEMPLATE_CATALOG.slice(0, 3);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col">
      <PublicHeader active="home" />

      <main className="flex-1">
        {/* Hero — Asymmetric Editorial Studio Composition */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-20">
          <div className="grid gap-10 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="font-body text-xs tracking-[0.16em] text-[var(--accent)]">
                Studio Undangan Pernikahan Digital
              </p>
              <h1
                className="font-display font-light tracking-tight leading-[1.06] text-[var(--text-primary)] max-w-xl"
                style={{
                  fontSize: "clamp(2.35rem, 4.4vw, 3.75rem)",
                  textWrap: "balance",
                }}
              >
                Rangkai undangan pernikahan yang terasa personal sejak pandangan pertama.
              </h1>
              <p className="font-body text-base text-[var(--text-secondary)] leading-relaxed max-w-[52ch]">
                Mulai gratis tanpa batas waktu. Lengkapi cerita, jadwal acara, foto, dan musik
                pilihan Anda—lalu bagikan tautan personal ke keluarga dan sahabat saat siap.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Link
                  href="/templates"
                  className="btn-editorial-filled inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 !w-auto !py-3 !px-6 min-h-[48px]"
                >
                  Mulai Buat Gratis
                  <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
                </Link>
                <Link
                  href="/i/nadia-dimas"
                  className="btn-editorial-sm min-h-[48px] !px-5 whitespace-nowrap shrink-0"
                >
                  Lihat Contoh Live
                </Link>
              </div>
              <p className="pt-4 border-t border-[var(--border-subtle)] font-body text-xs text-[var(--text-tertiary)] max-w-lg">
                Coba gratis tanpa batas waktu · Tanpa langganan bulanan · Aktif 12 bulan sejak tayang
              </p>
            </div>

            <div className="lg:col-span-6 grid grid-cols-12 gap-3 sm:gap-4 items-stretch min-h-[320px] lg:min-h-[480px]">
              <div className="col-span-8 relative overflow-hidden border border-[var(--border)] bg-[var(--bg-secondary)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvePreviewImageUrl("/images/gallery-0.jpg", 828)}
                  alt="Contoh tampilan undangan pernikahan digital KalaNikah"
                  width={828}
                  height={1242}
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex flex-col justify-end p-5 sm:p-6 text-white">
                  <p className="font-body text-xs tracking-[0.12em] opacity-85">
                    Contoh Undangan · Botanical Sage
                  </p>
                  <p className="font-display italic text-3xl leading-tight mt-1">
                    Nadia &amp; Dimas
                  </p>
                  <Link
                    href="/i/nadia-dimas"
                    className="mt-2 inline-flex items-center min-h-[36px] font-body text-xs underline underline-offset-4 hover:opacity-80 w-fit whitespace-nowrap"
                  >
                    Buka undangan contoh
                  </Link>
                </div>
              </div>

              <div className="col-span-4 grid grid-rows-2 gap-3 sm:gap-4">
                <Link
                  href="/templates/editorial-gold"
                  className="group relative overflow-hidden border border-[var(--border)] bg-[var(--bg-secondary)] block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl("/images/templates/thumb-editorial-gold.jpg", 420)}
                    alt="Pratinjau desain Editorial Gold"
                    width={420}
                    height={560}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 py-2.5 text-white">
                    <span className="font-body text-[11px] leading-tight block truncate">
                      Editorial Gold
                    </span>
                  </div>
                </Link>
                <Link
                  href="/templates/the-letter"
                  className="group relative overflow-hidden border border-[var(--border)] bg-[var(--bg-secondary)] block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl("/images/templates/thumb-the-letter.jpg", 420)}
                    alt="Pratinjau desain The Letter"
                    width={420}
                    height={560}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 py-2.5 text-white">
                    <span className="font-body text-[11px] leading-tight block truncate">
                      The Letter
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Templates */}
        <section
          id="templates"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-18 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
              <div className="space-y-1.5 max-w-xl">
                <p className="font-body text-xs tracking-[0.14em] text-[var(--accent)]">
                  Koleksi Desain
                </p>
                <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                  Desain bernuansa editorial yang siap disesuaikan.
                </h2>
              </div>
              <Link
                href="/templates"
                className="inline-flex items-center min-h-[44px] font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap shrink-0"
              >
                Lihat Koleksi Desain ({TEMPLATE_CATALOG.length})
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {featuredTemplates.map((item) => {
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
                          src={resolvePreviewImageUrl(item.previewImage, 640)}
                          alt={`Sampul desain ${item.label}`}
                          width={640}
                          height={480}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      </div>

                      <div className="p-5 space-y-1.5">
                        <p className="font-body text-xs text-[var(--text-tertiary)] capitalize">
                          {item.category} · {palette.label}
                        </p>
                        <h3 className="font-display text-2xl text-[var(--text-primary)]">
                          {item.label}
                        </h3>
                        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 py-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                      <Link
                        href={`/templates/${item.slug}`}
                        className="inline-flex items-center justify-center min-h-[44px] px-2 font-body text-xs uppercase tracking-[0.12em] text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap"
                      >
                        Lihat Contoh
                      </Link>
                      <Link
                        href={`/dashboard?template=${encodeURIComponent(item.slug)}`}
                        className="inline-flex items-center justify-center min-h-[44px] px-3 font-body text-xs font-medium uppercase tracking-[0.1em] text-[var(--accent)] hover:underline whitespace-nowrap"
                      >
                        Pilih Desain Ini
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works — 3 simple steps */}
        <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-8">
            <div className="max-w-xl space-y-1.5">
              <p className="font-body text-xs tracking-[0.14em] text-[var(--accent)]">
                Cara Kerja
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Tiga langkah tenang sampai siap dibagikan.
              </h2>
            </div>

            <ol className="grid gap-6 md:grid-cols-3">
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
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
                Harga
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Coba gratis. Bayar saat siap ditayangkan.
              </h2>
            </div>
            <Link
              href="/pricing"
              className="inline-flex items-center min-h-[44px] font-body text-sm text-[var(--text-primary)] underline underline-offset-4 hover:text-[var(--accent)] whitespace-nowrap shrink-0"
            >
              Lihat Semua Harga
            </Link>
          </div>

          {/* Free Draft Editorial Strip */}
          {(() => {
            const freePlan = plans.find((pkg) => pkg.priceIdr <= 0);
            const paidPlans = plans.filter((pkg) => pkg.priceIdr > 0);
            return (
              <>
                {freePlan && (
                  <div className="border border-[var(--border)] bg-[var(--bg-secondary)] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <p className="eyebrow text-[var(--accent)]">
                        {freePlan.name} · {formatIdr(freePlan.priceIdr)}
                      </p>
                      <p className="font-body text-sm text-[var(--text-primary)] leading-relaxed">
                        Susun draft undangan, unggah foto, dan pratinjau tampilan tamu tanpa batas
                        waktu. Anda baru membayar per undangan saat siap menayangkan.
                      </p>
                    </div>
                    <Link
                      href="/templates"
                      className="btn-editorial inline-flex items-center justify-center min-h-[44px] !w-auto !px-5 whitespace-nowrap shrink-0"
                    >
                      Mulai Buat Gratis
                    </Link>
                  </div>
                )}

                <div
                  className={
                    paidPlans.length === 1
                      ? "grid gap-5 max-w-2xl"
                      : "grid gap-5 md:grid-cols-2"
                  }
                >
                  {paidPlans.map((pkg) => (
                    <article
                      key={pkg.code}
                      className={`border bg-[var(--bg-elevated)] p-6 flex flex-col justify-between gap-5 ${
                        pkg.isFeatured ? "border-[var(--text-primary)]" : "border-[var(--border)]"
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-display text-2xl text-[var(--text-primary)]">
                            {pkg.name}
                          </h3>
                          {pkg.isFeatured && (
                            <span className="font-body text-xs text-[var(--accent)]">
                              Populer
                            </span>
                          )}
                        </div>
                        <p className="font-display text-4xl text-[var(--text-primary)] tabular-nums">
                          {formatIdr(pkg.priceIdr)}
                        </p>
                        <p className="font-body text-xs text-[var(--text-tertiary)]">
                          {getBillingCycleLabel(pkg.billingCycle)}
                        </p>
                        <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed pt-2 border-t border-[var(--border-subtle)]">
                          {pkg.tagline}
                        </p>
                      </div>

                      <Link
                        href="/templates"
                        className={`${
                          pkg.isFeatured ? "btn-editorial-filled" : "btn-editorial"
                        } inline-flex items-center justify-center gap-2 min-h-[46px] whitespace-nowrap`}
                      >
                        Mulai dengan {pkg.name}
                      </Link>
                    </article>
                  ))}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] font-body text-xs text-[var(--text-secondary)]">
                  <span>
                    Mengelola banyak undangan untuk klien atau Wedding Organizer?
                  </span>
                  <Link
                    href="/business"
                    className="text-[var(--accent)] underline underline-offset-4 hover:opacity-80 whitespace-nowrap"
                  >
                    Lihat Program Reseller &rarr;
                  </Link>
                </div>
              </>
            );
          })()}
        </section>

        {/* Short FAQ */}
        <section
          id="faq"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-6">
            <div className="space-y-1.5 max-w-xl">
              <p className="font-body text-xs tracking-[0.18em] uppercase text-[var(--accent)]">
                Pertanyaan Umum
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Yang sering ditanyakan.
              </h2>
            </div>

            <div className="divide-y divide-[var(--border)] border-y border-[var(--border)] bg-[var(--bg-elevated)]">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 min-h-[52px] font-body text-sm sm:text-base font-medium text-[var(--text-primary)] hover:bg-[var(--bg-primary)]/60 transition-colors">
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

        {/* Closing CTA */}
        <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--text-primary)]">
                Siap membuat undangan pernikahan Anda?
              </h2>
              <p className="font-body text-sm md:text-base text-[var(--text-secondary)]">
                Pilih desain favorit dan mulai isi data Anda sekarang—gratis.
              </p>
            </div>
            <Link
              href="/templates"
              className="btn-editorial-filled inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 !w-auto !py-3 !px-7 min-h-[48px]"
            >
              Mulai Buat Gratis
              <ArrowRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

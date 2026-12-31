import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicHeader } from "@/src/components/public/PublicHeader";
import { PublicFooter } from "@/src/components/public/PublicFooter";
import {
  TEMPLATE_CATALOG,
  TEMPLATE_CATEGORY_LABELS,
} from "@/src/modules/invitations/templates-catalog";
import { listActivePackages } from "@/src/modules/billing/supabase-billing";
import { formatIdr, getBillingCycleLabel } from "@/src/modules/billing/packages-catalog";
import { themes } from "@/src/data/theme";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { BRAND_META_SUFFIX, BRAND_NAME, getSiteUrl } from "@/src/config/brand";

export const dynamic = "force-dynamic";

const homeDescription = `Buat undangan pernikahan digital yang berkarakter bersama ${BRAND_NAME}. Susun cerita, foto, musik, dan RSVP dengan tenang, lalu bagikan tautan personal lewat WhatsApp.`;

export const metadata: Metadata = {
  title: BRAND_META_SUFFIX,
  description: homeDescription,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: BRAND_META_SUFFIX,
    description: homeDescription,
    url: "/",
    type: "website",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: BRAND_META_SUFFIX }],
  },
  twitter: {
    card: "summary_large_image",
    title: BRAND_META_SUFFIX,
    description: homeDescription,
    images: ["/twitter-image"],
  },
};

const CRAFT_PILLARS = [
  {
    index: "01",
    title: "Desain berkarakter, bukan cetakan seragam",
    description:
      "Setiap koleksi memiliki tipografi, proporsi, dan palet warna sendiri yang tetap terjaga saat Anda mengganti foto dan teks.",
  },
  {
    index: "02",
    title: "Musik latar dan lirik tersinkron",
    description:
      "Pilih lagu dari koleksi studio atau unggah MP3 pilihan Anda, lengkap dengan lirik yang berjalan mengikuti alunan musik.",
  },
  {
    index: "03",
    title: "Tautan personal siap kirim via WhatsApp",
    description:
      "Buat tautan berbeda untuk setiap nama tamu agar sapaan pembuka terasa hangat tanpa menulis pesan satu per satu.",
  },
  {
    index: "04",
    title: "Konfirmasi kehadiran dan ucapan langsung",
    description:
      "Pantau daftar tamu, kehadiran, serta doa yang masuk dari satu tempat—dan bebas perbarui detail acara kapan saja.",
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: "01.",
    title: "Pilih desain",
    description:
      "Telusuri koleksi desain kami dan lihat contoh tampilannya di layar ponsel maupun desktop.",
  },
  {
    step: "02.",
    title: "Isi cerita dan foto",
    description:
      "Lengkapi nama mempelai, jadwal acara, galeri foto, serta musik. Perubahan tersimpan otomatis.",
  },
  {
    step: "03.",
    title: "Terbitkan dan bagikan",
    description:
      "Periksa hasil akhir bersama pasangan, lunasi saat siap tayang, lalu kirim tautan ke tamu.",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Apakah saya harus langsung membayar untuk mencoba?",
    a: "Tidak. Anda dapat memilih desain, mengisi cerita, menambah foto, dan memeriksa tampilannya secara gratis. Pembayaran hanya dilakukan saat undangan siap ditayangkan.",
  },
  {
    q: "Apakah tamu bisa melihat sebelum saya selesai menyusun?",
    a: "Tidak. Perubahan Anda tersimpan pribadi dan baru tampil ke tamu setelah Anda menekan Terbitkan.",
  },
  {
    q: "Berapa lama undangan aktif setelah diterbitkan?",
    a: "Paket Personal aktif 12 bulan sejak publikasi berhasil tanpa langganan bulanan otomatis. Untuk reseller dan WO, setiap poin memberi masa aktif 6 bulan.",
  },
  {
    q: "Bisakah saya mengganti desain atau foto setelah tayang?",
    a: "Bisa. Anda bebas mengganti desain template, foto, lagu, dan teks kapan saja selama masa aktif tanpa kehilangan data tamu maupun RSVP.",
  },
] as const;

export default async function KalaNikahHomePage() {
  const { packages } = await listActivePackages(false);
  const plans = packages.filter((p) => p.kind === "plan");
  const freePlan = plans.find((pkg) => pkg.priceIdr <= 0);
  const paidPlans = plans.filter((pkg) => pkg.priceIdr > 0);

  const leadTemplate = TEMPLATE_CATALOG.find((t) => t.slug === "editorial-gold") ?? TEMPLATE_CATALOG[0]!;
  const secondaryTemplates = [
    TEMPLATE_CATALOG.find((t) => t.slug === "the-letter"),
    TEMPLATE_CATALOG.find((t) => t.slug === "botanical-sage"),
  ].filter((t): t is (typeof TEMPLATE_CATALOG)[number] => Boolean(t) && t?.slug !== leadTemplate.slug);

  const stripSlugs = new Set([leadTemplate.slug, ...secondaryTemplates.map((t) => t.slug)]);
  const stripTemplates = TEMPLATE_CATALOG.filter((t) => !stripSlugs.has(t.slug)).slice(0, 4);

  const leadPalette = themes[leadTemplate.theme];
  const siteUrl = getSiteUrl();
  const minPaidPrice = paidPlans.length > 0 ? Math.min(...paidPlans.map((p) => p.priceIdr)) : 0;

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: BRAND_NAME,
        url: siteUrl,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        inLanguage: "id-ID",
        description: homeDescription,
        offers: {
          "@type": "Offer",
          priceCurrency: "IDR",
          price: minPaidPrice > 0 ? minPaidPrice : 0,
          availability: "https://schema.org/InStock",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="kn-workspace min-h-screen bg-[var(--ws-canvas)] text-[var(--ws-text)] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      <PublicHeader active="home" />

      <main className="flex-1">
        {/* 1. Hero — Warm Workspace Masthead */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-10 md:pt-14 md:pb-20">
          <div className="grid gap-7 lg:gap-10 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-4 sm:space-y-5">
              <p className="text-xs font-medium text-[var(--accent-text)]">
                Studio Undangan Pernikahan Digital
              </p>
              <h1
                className="font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--ws-text)] max-w-xl"
                style={{
                  fontSize: "clamp(1.875rem, 4.4vw, 3.5rem)",
                  textWrap: "balance",
                }}
              >
                Rangkai undangan pernikahan yang terasa personal sejak pandangan pertama.
              </h1>
              <p className="text-sm sm:text-base text-[var(--ws-text-secondary)] leading-relaxed max-w-[50ch]">
                Setiap pasangan membawa cerita yang berbeda. Susun undangan gratis bersama pasangan,
                lengkapi foto dan musik pilihan, lalu bagikan saat semuanya terasa tepat.
              </p>
              <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                <Link
                  href="/templates"
                  className="ws-btn-primary min-h-[48px] px-6 justify-center whitespace-nowrap shrink-0"
                >
                  Mulai Buat Gratis
                  <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
                </Link>
                <Link
                  href="/i/nadia-dimas"
                  className="ws-btn-secondary min-h-[48px] px-5 justify-center whitespace-nowrap shrink-0"
                >
                  Lihat Contoh Live
                </Link>
              </div>
              <p className="pt-4 border-t border-[var(--ws-border-subtle)] text-xs text-[var(--ws-text-muted)] max-w-lg">
                Coba gratis tanpa batas waktu · Tanpa langganan bulanan · Aktif 12 bulan sejak tayang
              </p>
            </div>

            <div className="lg:col-span-6 grid grid-cols-12 gap-3 sm:gap-4 items-stretch min-h-[260px] sm:min-h-[340px] lg:min-h-[480px]">
              <div className="col-span-8 relative overflow-hidden rounded-2xl bg-[var(--ws-soft)] shadow-[var(--ws-shadow-card)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvePreviewImageUrl("/assets/wedding/botanical-sage/cover.webp", 828)}
                  alt="Contoh tampilan undangan pernikahan digital KalaNikah"
                  width={828}
                  height={1242}
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 sm:p-6 text-white">
                  <p className="text-xs opacity-85">
                    Contoh Langsung · Botanical Sage
                  </p>
                  <p className="font-editorial-specimen italic text-2xl sm:text-4xl leading-tight mt-0.5">
                    Nadia &amp; Dimas
                  </p>
                  <Link
                    href="/i/nadia-dimas"
                    className="mt-1 inline-flex items-center min-h-[44px] sm:min-h-[36px] text-xs font-medium underline underline-offset-4 hover:opacity-80 w-fit whitespace-nowrap"
                  >
                    Buka undangan contoh
                  </Link>
                </div>
              </div>

              <div className="col-span-4 grid grid-rows-2 gap-3 sm:gap-4">
                <Link
                  href="/templates/editorial-gold"
                  className="group relative overflow-hidden rounded-2xl bg-[var(--ws-soft)] shadow-[var(--ws-shadow-card)] block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl("/images/templates/thumb-editorial-gold.jpg?v=20261230", 384)}
                    alt="Pratinjau desain Editorial Gold"
                    width={384}
                    height={560}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-3 py-2.5 text-white">
                    <span className="text-xs font-medium leading-tight block truncate">
                      Editorial Gold
                    </span>
                  </div>
                </Link>
                <Link
                  href="/templates/the-letter"
                  className="group relative overflow-hidden rounded-2xl bg-[var(--ws-soft)] shadow-[var(--ws-shadow-card)] block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl("/images/templates/thumb-the-letter.jpg?v=20261230", 384)}
                    alt="Pratinjau desain The Letter"
                    width={384}
                    height={560}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-3 py-2.5 text-white">
                    <span className="text-xs font-medium leading-tight block truncate">
                      The Letter
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Curated Lookbook — Soft Rounded Workspace Cards */}
        <section
          id="templates"
          className="border-t border-[var(--ws-border-subtle)] bg-[var(--ws-surface)]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-20 space-y-7 md:space-y-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-xl">
                <p className="text-xs font-medium text-[var(--accent-text)]">
                  Koleksi Pilihan
                </p>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-[var(--ws-text)]">
                  Setiap desain dirancang dengan karakter tersendiri.
                </h2>
              </div>
              <Link
                href="/templates"
                className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-4 whitespace-nowrap shrink-0"
              >
                Jelajahi {TEMPLATE_CATALOG.length} desain
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {/* Lead Edition + Secondary Editions */}
            <div className="grid gap-6 lg:grid-cols-12 items-stretch">
              <article className="lg:col-span-7 ws-card overflow-hidden flex flex-col group">
                <Link
                  href={`/templates/${leadTemplate.slug}`}
                  className="block relative aspect-[4/3] overflow-hidden bg-[var(--ws-soft)]"
                  style={{ backgroundColor: leadPalette.bgSecondary }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl(leadTemplate.previewImage, 828)}
                    alt={`Sampul desain ${leadTemplate.label}`}
                    width={828}
                    height={621}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                </Link>
                <div className="p-6 flex flex-col flex-1 justify-between gap-5">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ws-text-muted)]">
                      <span>
                        Edisi Unggulan · {TEMPLATE_CATEGORY_LABELS[leadTemplate.category]} · {leadPalette.label}
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0" aria-hidden="true">
                        <span
                          className="h-3 w-3 rounded-full border border-[var(--ws-border)]"
                          style={{ backgroundColor: leadPalette.bgPrimary }}
                        />
                        <span
                          className="h-3 w-3 rounded-full border border-[var(--ws-border)]"
                          style={{ backgroundColor: leadPalette.accent }}
                        />
                      </span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ws-text)] leading-tight">
                      {leadTemplate.label}
                    </h3>
                    <p className="text-sm sm:text-base text-[var(--ws-text-secondary)] leading-relaxed max-w-[58ch]">
                      {leadTemplate.description}
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                    <Link
                      href={`/dashboard?template=${encodeURIComponent(leadTemplate.slug)}`}
                      className="ws-btn-primary min-h-[44px] justify-center whitespace-nowrap"
                    >
                      Pilih Desain Ini
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <Link
                      href={`/templates/${leadTemplate.slug}`}
                      className="ws-btn-secondary min-h-[44px] justify-center whitespace-nowrap"
                    >
                      Lihat pratinjau penuh
                    </Link>
                  </div>
                </div>
              </article>

              <div className="lg:col-span-5 flex flex-col gap-4">
                {secondaryTemplates.map((item) => {
                  const palette = themes[item.theme];
                  return (
                    <article
                      key={item.slug}
                      className="ws-card p-4 flex gap-4 items-start group"
                    >
                      <Link
                        href={`/templates/${item.slug}`}
                        className="w-24 sm:w-28 aspect-[3/4] shrink-0 overflow-hidden rounded-xl bg-[var(--ws-soft)] block"
                        style={{ backgroundColor: palette.bgSecondary }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolvePreviewImageUrl(item.previewImage, 384)}
                          alt={`Sampul desain ${item.label}`}
                          width={384}
                          height={512}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </Link>
                      <div className="min-w-0 flex-1 space-y-2 py-0.5">
                        <p className="text-xs text-[var(--ws-text-muted)]">
                          {TEMPLATE_CATEGORY_LABELS[item.category]} · {palette.label}
                        </p>
                        <h3 className="text-lg font-semibold text-[var(--ws-text)] leading-snug">
                          {item.label}
                        </h3>
                        <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                        <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium">
                          <Link
                            href={`/templates/${item.slug}`}
                            className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-[var(--ws-text)] hover:text-[var(--accent-text)] underline underline-offset-4 whitespace-nowrap"
                          >
                            Lihat contoh
                          </Link>
                          <Link
                            href={`/dashboard?template=${encodeURIComponent(item.slug)}`}
                            className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-[var(--accent-text)] hover:underline whitespace-nowrap"
                          >
                            Pakai desain
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}

                <div className="ws-card-soft p-5 space-y-1.5 mt-auto">
                  <p className="text-sm font-semibold text-[var(--ws-text)]">
                    Belum yakin memilih?
                  </p>
                  <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                    Semua data yang Anda isi tetap aman saat mengganti desain kapan saja di dalam studio.
                  </p>
                </div>
              </div>
            </div>

            {/* Quiet Gallery Strip — Additional Editions */}
            {stripTemplates.length > 0 ? (
              <div className="pt-4 space-y-4">
                <p className="text-xs font-medium text-[var(--ws-text-muted)]">
                  Lainnya dari koleksi kami
                </p>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                  {stripTemplates.map((item) => {
                    const palette = themes[item.theme];
                    return (
                      <Link
                        key={item.slug}
                        href={`/templates/${item.slug}`}
                        className="group ws-card overflow-hidden block transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div
                          className="aspect-[4/3] overflow-hidden bg-[var(--ws-soft)]"
                          style={{ backgroundColor: palette.bgSecondary }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={resolvePreviewImageUrl(item.previewImage, 640)}
                            alt={`Desain ${item.label}`}
                            width={640}
                            height={480}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
                          <span className="text-sm font-semibold text-[var(--ws-text)] group-hover:text-[var(--accent-text)] transition-colors truncate">
                            {item.label}
                          </span>
                          <span className="text-xs text-[var(--ws-text-muted)] shrink-0">
                            {TEMPLATE_CATEGORY_LABELS[item.category]}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {/* 3. Espresso-Ink Craft Band — Warm Contrast Chapter */}
        <section className="bg-[var(--surface-ink)] text-[var(--surface-ink-fg)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-20 grid gap-7 lg:gap-10 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              <div className="space-y-2.5 max-w-xl">
                <p className="text-xs font-medium text-[var(--accent-muted)]">
                  Dirancang dengan Teliti
                </p>
                <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] leading-[1.12] text-[var(--surface-ink-fg)]">
                  Detail kecil yang membuat undangan terasa hidup.
                </h2>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
                {CRAFT_PILLARS.map((item) => (
                  <div
                    key={item.index}
                    className="rounded-2xl border border-[var(--surface-ink-border)] bg-white/[0.03] p-4 sm:p-5 space-y-1.5 sm:space-y-2"
                  >
                    <span className="text-xs font-semibold text-[var(--accent-muted)] tabular-nums block">
                      {item.index}
                    </span>
                    <h3 className="text-base font-semibold text-[var(--surface-ink-fg)] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[var(--surface-ink-muted)] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <figure className="space-y-3">
                <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-[var(--surface-ink-border)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl("/assets/wedding/editorial-gold/cover.webp", 750)}
                    alt="Momen pasangan pada pratinjau undangan KalaNikah"
                    width={750}
                    height={938}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="text-xs text-[var(--surface-ink-muted)] leading-relaxed">
                  Galeri foto, kutipan pembuka, dan cerita perjalanan pasangan terbingkai rapi di setiap ukuran layar.
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* 4. How It Works — Warm Soft Surface with Cards */}
        <section className="bg-[var(--ws-soft)] border-b border-[var(--ws-border-subtle)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-20 space-y-6 md:space-y-8">
            <div className="max-w-xl space-y-1.5">
              <p className="text-xs font-medium text-[var(--accent-text)]">
                Alur Pembuatan
              </p>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-[var(--ws-text)]">
                Tiga langkah tenang sampai siap dibagikan.
              </h2>
            </div>

            <ol className="grid gap-4 md:gap-5 md:grid-cols-3">
              {WORKFLOW_STEPS.map((item) => (
                <li key={item.step} className="ws-card p-5 sm:p-6 space-y-2">
                  <p className="text-xs font-semibold text-[var(--accent-text)] tabular-nums">
                    Langkah {item.step.replace(".", "")}
                  </p>
                  <h3 className="text-xl font-semibold text-[var(--ws-text)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 5. Pricing — Rounded Workspace Cards */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-20 space-y-6 md:space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <p className="text-xs font-medium text-[var(--accent-text)]">
                Harga Transparan
              </p>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-[var(--ws-text)]">
                Susun gratis. Bayar saat siap ditayangkan.
              </h2>
            </div>
            <Link
              href="/pricing"
              className="ws-btn-secondary !min-h-[44px] sm:!min-h-[40px] !px-4 whitespace-nowrap shrink-0"
            >
              Bandingkan rincian paket
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-12 items-stretch">
            {freePlan ? (
              <div className="lg:col-span-5 ws-card-soft p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[var(--ws-text-muted)]">
                    Sebelum Terbit
                  </p>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-2xl font-semibold text-[var(--ws-text)]">
                      {freePlan.name}
                    </h3>
                    <span className="text-2xl font-semibold text-[var(--ws-text)] tabular-nums">
                      {formatIdr(freePlan.priceIdr)}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
                    Buat konsep undangan, unggah foto, pilih lagu, dan lihat pratinjau tampilan tamu
                    tanpa batas waktu sebelum memutuskan menerbitkan.
                  </p>
                </div>
                <Link
                  href="/templates"
                  className="ws-btn-secondary w-fit whitespace-nowrap"
                >
                  Mulai Buat Gratis
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            ) : null}

            <div className={`${freePlan ? "lg:col-span-7" : "lg:col-span-12"} space-y-5`}>
              {paidPlans.map((pkg) => (
                <article
                  key={pkg.code}
                  className="ws-card p-6 sm:p-7 h-full flex flex-col justify-between gap-6 border-[var(--ws-primary)]/20"
                >
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-[var(--accent-text)]">
                          Siap Dibagikan ke Tamu
                        </p>
                        <h3 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--ws-text)] mt-1">
                          {pkg.name}
                        </h3>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-3xl sm:text-4xl font-semibold tracking-[-0.02em] text-[var(--ws-text)] tabular-nums">
                          {formatIdr(pkg.priceIdr)}
                        </p>
                        <p className="text-xs text-[var(--ws-text-muted)] mt-1">
                          {getBillingCycleLabel(pkg.billingCycle, pkg.kind, pkg.code)}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed max-w-[60ch]">
                      Mencakup seluruh desain standar, musik latar, lirik tersinkron, daftar tamu &amp;
                      RSVP tak terbatas, ruang simpan media 200 MB, serta bebas edit selama masa aktif.
                      Layanan PhotoBooth, PhotoWall, dan domain sendiri tersedia terpisah bila dibutuhkan.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      href="/templates"
                      className="ws-btn-primary min-h-[46px] px-6 whitespace-nowrap"
                    >
                      Mulai dengan {pkg.name}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <Link
                      href="/business"
                      className="inline-flex items-center min-h-[44px] sm:min-h-0 text-xs font-medium text-[var(--ws-text-secondary)] underline underline-offset-4 hover:text-[var(--ws-text)]"
                    >
                      Kelola banyak undangan klien (Reseller / WO) →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Short FAQ — Rounded Accordion Card */}
        <section id="faq" className="border-t border-[var(--ws-border-subtle)] bg-[var(--ws-surface)]">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-20 space-y-5 md:space-y-6">
            <div className="space-y-1.5 max-w-xl">
              <p className="text-xs font-medium text-[var(--accent-text)]">
                Pertanyaan Umum
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--ws-text)]">
                Hal yang sering ditanyakan.
              </h2>
            </div>

            <div className="ws-card overflow-hidden divide-y divide-[var(--ws-border-subtle)]">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group px-5 sm:px-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 min-h-[56px] text-sm sm:text-base font-medium text-[var(--ws-text)] hover:text-[var(--accent-text)] transition-colors">
                    <span>{item.q}</span>
                    <span
                      aria-hidden="true"
                      className="text-xl font-light text-[var(--ws-text-muted)] shrink-0 transition-transform duration-200 group-open:rotate-45"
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
          </div>
        </section>

        {/* 7. Closing Invitation Card */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-20">
          <div className="ws-card p-5 sm:p-8 md:p-10 grid gap-6 md:gap-8 md:grid-cols-12 items-center">
            <div className="md:col-span-4 hidden md:block">
              <div className="aspect-[4/3] overflow-hidden rounded-xl bg-[var(--ws-soft)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvePreviewImageUrl("/assets/wedding/rose-terracotta/moment-wide.webp", 640)}
                  alt="Suasana hangat perayaan pernikahan"
                  width={640}
                  height={480}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="md:col-span-8 flex flex-col md:flex-row md:items-end justify-between gap-5 md:gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-[var(--ws-text)] leading-tight">
                  Siap merangkai undangan untuk hari baik Anda?
                </h2>
                <p className="text-sm sm:text-base text-[var(--ws-text-secondary)]">
                  Pilih satu desain yang paling dekat dengan cerita Anda dan mulai gratis hari ini.
                </p>
              </div>
              <Link
                href="/templates"
                className="ws-btn-primary min-h-[48px] px-6 w-full sm:w-auto justify-center whitespace-nowrap shrink-0"
              >
                Mulai Buat Gratis
                <ArrowRight size={15} strokeWidth={1.8} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

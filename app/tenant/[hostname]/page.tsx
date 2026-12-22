import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { BRAND_NAME } from "@/src/config/brand";
import { resolvePreviewImageUrl } from "@/src/lib/image-optimization";
import { resolveActiveDomainByHostname } from "@/src/modules/whitelabel/supabase-whitelabel";

export const dynamic = "force-dynamic";

interface TenantPageProps {
  params: Promise<{ hostname: string }>;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export async function generateMetadata({ params }: TenantPageProps): Promise<Metadata> {
  const { hostname } = await params;
  const resolved = await resolveActiveDomainByHostname(decodeURIComponent(hostname));
  if (!resolved || !resolved.tenant) {
    return { title: "Halaman Tidak Ditemukan" };
  }

  const brandName = resolved.tenant.branding.displayName;
  return {
    title: `${brandName} — Katalog Undangan Digital`,
    description: `Pilihan desain undangan pernikahan digital dari ${brandName}.`,
    openGraph: {
      title: `${brandName} — Katalog Undangan Digital`,
      description: `Pilihan desain undangan pernikahan digital dari ${brandName}.`,
      ...(resolved.tenant.branding.logoUrl
        ? { images: [resolved.tenant.branding.logoUrl] }
        : {}),
    },
  };
}

/**
 * Public partner storefront catalog (`/tenant/[hostname]`).
 * Strictly serves ONLY verified active custom/white-label domains with non-suspended tenants.
 */
export default async function TenantStorefrontPage({ params }: TenantPageProps) {
  const { hostname } = await params;
  const resolved = await resolveActiveDomainByHostname(decodeURIComponent(hostname));

  if (!resolved || !resolved.tenant) {
    notFound();
  }

  const { tenant, catalog } = resolved;
  const brandName = tenant.branding.displayName;
  const accentColor = tenant.branding.accentColor ?? "#6F5E4F";
  const hidePlatformCredit =
    tenant.tenantType === "whitelabel" && tenant.branding.hidePlatformBadge;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Partner Header */}
      <header
        className="border-b border-[var(--border)] bg-[var(--bg-elevated)]"
        style={{ borderTop: `3px solid ${accentColor}` }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {tenant.branding.logoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={tenant.branding.logoUrl}
                alt={`Logo ${brandName}`}
                className="h-9 w-auto max-w-[140px] object-contain shrink-0"
              />
            ) : null}
            <span className="font-display text-2xl font-light truncate">{brandName}</span>
          </div>
          <span className="font-body text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] shrink-0">
            Katalog Desain
          </span>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-12">
        <section className="max-w-2xl space-y-4">
          <p
            className="font-body text-xs uppercase tracking-[0.18em]"
            style={{ color: accentColor }}
          >
            {brandName}
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-light leading-tight text-[var(--text-primary)]">
            Koleksi Undangan Pernikahan Digital
          </h1>
          <p className="font-body text-sm md:text-base text-[var(--text-secondary)] leading-relaxed">
            Pilih desain favorit Anda untuk melihat pratinjau lengkap sebelum memesan melalui{" "}
            {brandName}.
          </p>
        </section>

        {/* Filtered Partner Catalog */}
        {catalog.length === 0 ? (
          <div className="border border-[var(--border)] bg-[var(--bg-elevated)] p-8 text-center font-body text-sm text-[var(--text-secondary)]">
            Katalog desain sedang disiapkan oleh {brandName}. Silakan kembali lagi sebentar lagi.
          </div>
        ) : (
          <section
            aria-label="Daftar Desain Undangan"
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8"
          >
            {catalog.map((item) => (
              <article
                key={item.key}
                className="border border-[var(--border)] bg-[var(--bg-elevated)] flex flex-col overflow-hidden"
              >
                <div className="aspect-[4/3] bg-[var(--bg-primary)] overflow-hidden border-b border-[var(--border-subtle)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolvePreviewImageUrl(item.previewImage, 640)}
                    alt={`Pratinjau desain ${item.label}`}
                    width={640}
                    height={480}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_22%]"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p
                      className="font-body text-[11px] uppercase tracking-[0.14em]"
                      style={{ color: accentColor }}
                    >
                      {item.category}
                    </p>
                    <h2 className="font-display text-2xl font-light text-[var(--text-primary)]">
                      {item.label}
                    </h2>
                    <p className="font-body text-xs text-[var(--text-secondary)] leading-relaxed">
                      {item.tagline}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <span className="font-body text-sm font-medium text-[var(--text-primary)] tabular-nums">
                      {item.customPriceIdr !== null
                        ? formatRupiah(item.customPriceIdr)
                        : "Hubungi kami"}
                    </span>
                    <Link
                      href={`/templates/${encodeURIComponent(item.slug)}`}
                      className="font-body text-xs uppercase tracking-[0.12em] inline-flex items-center gap-1.5 min-h-[36px] text-[var(--text-primary)] hover:opacity-75 transition-opacity"
                    >
                      Lihat Desain
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-body text-xs text-[var(--text-tertiary)]">
          <p>&copy; {new Date().getFullYear()} {brandName}</p>
          {!hidePlatformCredit ? <p>Didukung oleh {BRAND_NAME}</p> : null}
        </div>
      </footer>
    </div>
  );
}

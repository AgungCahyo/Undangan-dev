import Link from "next/link";
import { BRAND_NAME } from "@/src/config/brand";

/**
 * Shared editorial footer for public marketing pages (/, /templates, /pricing, /business).
 * Provides clear navigation without linking to unbuilt legal/support pages.
 */
export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg-secondary)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3 max-w-sm">
            <Link
              href="/"
              className="inline-block font-display text-3xl font-light tracking-tight text-[var(--text-primary)]"
            >
              {BRAND_NAME}
            </Link>
            <p className="font-body text-sm text-[var(--text-secondary)] leading-relaxed">
              Studio undangan pernikahan digital untuk merangkai kisah, jadwal acara, galeri foto,
              dan daftar tamu dalam satu tautan yang hangat.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="font-body text-xs font-medium tracking-[0.14em] text-[var(--text-tertiary)]">
              Jelajahi
            </p>
            <nav aria-label="Navigasi produk" className="flex flex-col items-start gap-1">
              <Link
                href="/templates"
                className="inline-flex items-center min-h-[36px] font-body text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                Koleksi Desain
              </Link>
              <Link
                href="/i/nadia-dimas"
                className="inline-flex items-center min-h-[36px] font-body text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                Contoh Undangan
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center min-h-[36px] font-body text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                Harga &amp; Paket
              </Link>
              <Link
                href="/business"
                className="inline-flex items-center min-h-[36px] font-body text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                Program Reseller &amp; WO
              </Link>
            </nav>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="font-body text-xs font-medium tracking-[0.14em] text-[var(--text-tertiary)]">
              Akun &amp; Studio
            </p>
            <nav aria-label="Navigasi akun" className="flex flex-col items-start gap-1">
              <Link
                href="/register"
                className="inline-flex items-center min-h-[36px] font-body text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                Buat Undangan Gratis
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center min-h-[36px] font-body text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                Masuk ke Akun
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center min-h-[36px] font-body text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                Dashboard Undangan
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 font-body text-xs text-[var(--text-tertiary)]">
          <span>
            &copy; {year} {BRAND_NAME}. Dirancang untuk perayaan pernikahan di Indonesia.
          </span>
          <span>Coba gratis · Aktif 12 bulan sejak tayang</span>
        </div>
      </div>
    </footer>
  );
}

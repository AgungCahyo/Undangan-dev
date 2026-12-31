import Link from "next/link";
import { BRAND_DOMAIN, BRAND_NAME } from "@/src/config/brand";
import { KalaNikahMark } from "@/src/components/brand/KalaNikahMark";

/**
 * Shared editorial footer for public marketing pages (/, /templates, /pricing, /business).
 * Provides clear navigation without linking to unbuilt legal/support pages.
 */
export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--ws-border-subtle)] bg-[var(--ws-surface)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-14">
        <div className="grid gap-7 md:gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-2.5 max-w-sm">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 min-h-[44px] sm:min-h-0 text-xl font-semibold tracking-[-0.025em] text-[var(--ws-text)]"
            >
              <KalaNikahMark size={30} />
              <span>{BRAND_NAME}</span>
            </Link>
            <p className="text-sm text-[var(--ws-text-secondary)] leading-relaxed">
              Studio undangan pernikahan digital untuk merangkai kisah, jadwal acara, galeri foto,
              dan daftar tamu dalam satu tautan yang hangat.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2">
            <p className="text-xs font-semibold text-[var(--ws-text)]">Jelajahi</p>
            <nav aria-label="Navigasi produk" className="flex flex-col items-start gap-0.5 sm:gap-1">
              <Link
                href="/templates"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] transition-colors whitespace-nowrap"
              >
                Koleksi Desain
              </Link>
              <Link
                href="/i/nadia-dimas"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] transition-colors whitespace-nowrap"
              >
                Contoh Undangan
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] transition-colors whitespace-nowrap"
              >
                Harga &amp; Paket
              </Link>
              <Link
                href="/business"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] transition-colors whitespace-nowrap"
              >
                Program Reseller &amp; WO
              </Link>
            </nav>
          </div>

          <div className="md:col-span-4 space-y-2">
            <p className="text-xs font-semibold text-[var(--ws-text)]">Akun &amp; Studio</p>
            <nav aria-label="Navigasi akun" className="flex flex-col items-start gap-0.5 sm:gap-1">
              <Link
                href="/register"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] transition-colors whitespace-nowrap"
              >
                Buat Undangan Gratis
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] transition-colors whitespace-nowrap"
              >
                Masuk ke Akun
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center min-h-[44px] sm:min-h-[36px] text-sm text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)] transition-colors whitespace-nowrap"
              >
                Dashboard Undangan
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-7 md:mt-10 pt-5 border-t border-[var(--ws-border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ws-text-muted)]">
          <span>
            &copy; {year} {BRAND_NAME} ({BRAND_DOMAIN}). Dirancang untuk perayaan pernikahan di Indonesia.
          </span>
          <span>Coba gratis · Tanpa langganan bulanan</span>
        </div>
      </div>
    </footer>
  );
}

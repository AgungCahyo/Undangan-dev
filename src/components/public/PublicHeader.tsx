import Link from "next/link";
import { BRAND_NAME } from "@/src/config/brand";

interface PublicHeaderProps {
  active?: "home" | "templates" | "pricing";
}

/**
 * Standalone public website navigation bar strictly separated from the
 * customer dashboard, platform administration, and guest invitation pages.
 */
export function PublicHeader({ active }: PublicHeaderProps) {
  return (
    <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
        <Link
          href="/"
          className="font-display text-2xl font-light tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
        >
          {BRAND_NAME}
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-6 font-body text-sm text-[var(--text-secondary)]"
        >
          <Link
            href="/templates"
            className={`whitespace-nowrap shrink-0 hover:text-[var(--text-primary)] transition-colors ${
              active === "templates" ? "text-[var(--text-primary)] underline underline-offset-4" : ""
            }`}
          >
            Template
          </Link>
          <Link
            href="/i/nadia-dimas"
            className="whitespace-nowrap shrink-0 hover:text-[var(--text-primary)] transition-colors"
          >
            Contoh
          </Link>
          <Link
            href="/pricing"
            className={`whitespace-nowrap shrink-0 hover:text-[var(--text-primary)] transition-colors ${
              active === "pricing" ? "text-[var(--text-primary)] underline underline-offset-4" : ""
            }`}
          >
            Harga
          </Link>
          <Link
            href="/dashboard"
            className="whitespace-nowrap shrink-0 hover:text-[var(--text-primary)] transition-colors"
          >
            Dashboard
          </Link>
        </nav>

        <div className="flex items-center shrink-0">
          <Link
            href="/login"
            className="btn-editorial-filled whitespace-nowrap shrink-0 !w-auto !py-2 !px-4"
          >
            Masuk / Daftar
          </Link>
        </div>
      </div>
    </header>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BRAND_NAME } from "@/src/config/brand";

interface PublicHeaderProps {
  active?: "home" | "templates" | "pricing" | "business";
}

type HeaderSessionState = "guest" | "personal" | "reseller" | "admin";

const NAV_LINKS = [
  { href: "/templates", label: "Desain", key: "templates" as const },
  { href: "/i/nadia-dimas", label: "Contoh", key: undefined },
  { href: "/pricing", label: "Harga", key: "pricing" as const },
  { href: "/business", label: "Reseller", key: "business" as const },
];

/**
 * Standalone public website navigation bar strictly separated from the
 * customer dashboard, platform administration, and guest invitation pages.
 * Keeps public pages statically cacheable by resolving minimal session state
 * client-side against GET /api/auth/session without blocking SSR.
 */
export function PublicHeader({ active }: PublicHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sessionState, setSessionState] = useState<HeaderSessionState>("guest");

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();

    void fetch("/api/auth/session", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            role?: "personal" | "reseller" | "admin";
          } | null
        ) => {
          if (!mounted || !data?.authenticated || !data.role) return;
          // Admin operational access stays intentionally isolated from customer header CTAs.
          setSessionState(data.role);
        }
      )
      .catch(() => {
        // Keep neutral guest CTA if offline or aborted.
      });

    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const primaryCta =
    sessionState === "personal"
      ? { href: "/dashboard", label: "Dashboard" }
      : sessionState === "reseller"
        ? { href: "/business/dashboard", label: "Dashboard Reseller" }
        : { href: "/login", label: "Masuk" };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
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
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={link.key && active === link.key ? "page" : undefined}
              className={`whitespace-nowrap shrink-0 hover:text-[var(--text-primary)] transition-colors ${
                link.key && active === link.key
                  ? "text-[var(--text-primary)] underline underline-offset-4"
                  : ""
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={primaryCta.href}
            className="hidden sm:inline-flex items-center justify-center btn-editorial-filled whitespace-nowrap shrink-0 !w-auto !py-2 !px-4 min-h-[40px]"
          >
            {primaryCta.label}
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="public-mobile-nav"
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="md:hidden inline-flex items-center justify-center h-11 w-11 border border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--text-primary)]"
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id="public-mobile-nav"
          aria-label="Navigasi seluler"
          className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-4 space-y-1"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              aria-current={link.key && active === link.key ? "page" : undefined}
              className={`flex items-center min-h-[44px] px-3 font-body text-sm border-b border-[var(--border-subtle)] last:border-b-0 ${
                link.key && active === link.key
                  ? "text-[var(--text-primary)] font-medium"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {link.label}
            </Link>
          ))}
          {sessionState === "personal" || sessionState === "reseller" ? (
            <div className="pt-3">
              <Link
                href={primaryCta.href}
                onClick={() => setMenuOpen(false)}
                className="btn-editorial-filled !w-full !py-2.5 !px-3 min-h-[44px] flex items-center justify-center whitespace-nowrap"
              >
                {primaryCta.label}
              </Link>
            </div>
          ) : (
            <div className="pt-3 grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="btn-editorial-sm min-h-[44px] justify-center"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                onClick={() => setMenuOpen(false)}
                className="btn-editorial-filled !w-auto !py-2.5 !px-3 !tracking-[0.14em] min-h-[44px] flex items-center justify-center text-center whitespace-nowrap"
              >
                Daftar Gratis
              </Link>
            </div>
          )}
        </nav>
      ) : null}
    </header>
  );
}

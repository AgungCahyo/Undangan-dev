"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { BRAND_NAME } from "@/src/config/brand";

export type WorkspaceSection = "invitations" | "billing" | "account" | "business";

interface WorkspaceHeaderProps {
  active?: WorkspaceSection;
  workspaceName?: string;
  userEmail?: string;
  tenantType?: "personal" | "reseller" | "whitelabel";
}

const PERSONAL_LINKS: ReadonlyArray<{
  key: WorkspaceSection;
  href: string;
  label: string;
}> = [
  { key: "invitations", href: "/dashboard", label: "Undangan Saya" },
  { key: "billing", href: "/dashboard/billing", label: "Paket & Pembayaran" },
  { key: "account", href: "/dashboard/account", label: "Pengaturan Akun" },
];

const RESELLER_LINKS: ReadonlyArray<{
  key: WorkspaceSection;
  href: string;
  label: string;
}> = [
  { key: "business", href: "/business/dashboard", label: "Kelola Klien" },
  { key: "invitations", href: "/dashboard", label: "Undangan Saya" },
  { key: "billing", href: "/business/dashboard?tab=points", label: "Poin & Riwayat" },
  { key: "account", href: "/dashboard/account", label: "Pengaturan Akun" },
];

/**
 * Unified authenticated navigation header shared across
 * /dashboard, /dashboard/billing, /dashboard/account, /business/dashboard, and /business/onboarding.
 * Keeps personal couple accounts focused on their own invitations, payments, and account,
 * while approved reseller/whitelabel workspaces get reseller-first navigation.
 */
export function WorkspaceHeader({
  active,
  workspaceName,
  userEmail,
  tenantType = "personal",
}: WorkspaceHeaderProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const isReseller = tenantType !== "personal";
  const navLinks = isReseller ? RESELLER_LINKS : PERSONAL_LINKS;

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2.5 md:py-0 flex flex-wrap md:flex-nowrap items-center justify-between gap-x-6 gap-y-1.5">
        {/* Zone 1: Brand + quiet business name when in partner mode */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <Link
            href={isReseller ? "/business/dashboard" : "/dashboard"}
            className="font-display text-xl font-light tracking-tight text-[var(--text-primary)] hover:text-[var(--accent)] whitespace-nowrap shrink-0"
          >
            {BRAND_NAME}
          </Link>
          {tenantType !== "personal" && workspaceName ? (
            <>
              <span aria-hidden="true" className="text-[var(--border)] hidden sm:inline">
                /
              </span>
              <span className="font-body text-xs text-[var(--text-tertiary)] truncate max-w-[160px] hidden sm:inline">
                {workspaceName}
              </span>
            </>
          ) : null}
        </div>

        {/* Zone 2: Primary navigation */}
        <nav
          aria-label="Navigasi akun"
          className="order-3 md:order-2 w-full md:w-auto flex items-center gap-4 sm:gap-6 border-t md:border-t-0 border-[var(--border-subtle)] pt-1 md:pt-0 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0"
        >
          {navLinks.map((link) => {
            const isActive = active === link.key;
            return (
              <Link
                key={link.key}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={`snap-start inline-flex items-center min-h-[42px] md:min-h-[64px] font-body text-xs sm:text-sm whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  isActive
                    ? "border-[var(--text-primary)] text-[var(--text-primary)] font-medium"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Account & sign-out */}
        <div className="order-2 md:order-3 flex items-center gap-3 shrink-0">
          {userEmail ? (
            <span className="font-body text-xs text-[var(--text-tertiary)] hidden lg:inline max-w-[170px] truncate">
              {userEmail}
            </span>
          ) : null}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="btn-editorial-sm min-h-[36px] !py-1.5 !px-3 whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <LogOut size={13} strokeWidth={1.7} aria-hidden="true" />
            <span>{signingOut ? "Keluar..." : "Keluar"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

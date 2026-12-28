import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildResellerCreditIdempotencyKey,
  getResellerPublishCostIdr,
  validateResellerTopupAmount,
} from "./credit-helpers";

describe("reseller system invariants (Prepaid Points + legacy migration safety)", () => {
  it("keeps legacy credit helper functions intact for audit/migration conversion", () => {
    expect(getResellerPublishCostIdr("basic")).toBe(25000);
    expect(getResellerPublishCostIdr("premium")).toBe(45000);
    expect(validateResellerTopupAmount(24999).ok).toBe(false);
    expect(validateResellerTopupAmount(25000).ok).toBe(true);
    expect(validateResellerTopupAmount(50000001).ok).toBe(false);

    const k1 = buildResellerCreditIdempotencyKey("consume", "inv-123", "req-abc");
    const k2 = buildResellerCreditIdempotencyKey("consume", "inv-123", "req-abc");
    expect(k1).toBe(k2);
    expect(k1).toBe("rc:consume:inv-123:req-abc");
  });

  it("separates reseller application status from account status in migration 033", () => {
    const sql = readFileSync("supabase/migrations/033_reseller_applications_and_hardening.sql", "utf8");
    expect(sql).toContain("create table if not exists public.reseller_applications");
    expect(sql).toContain("check (status in ('pending', 'approved', 'rejected'))");
    expect(sql).toContain("revoke insert, update, delete on public.reseller_applications from authenticated");
    expect(sql).toContain("invitations_protect_publication_fields");
    expect(sql).toContain("revoke insert, update, delete on public.entitlements from anon, authenticated");
    expect(sql).toContain("IDEMPOTENCY_KEY_CONFLICT");
    expect(sql).toContain("RESELLER_NOT_APPROVED");
    expect(sql).toContain("WORKSPACE_SUSPENDED");
    expect(sql).toContain("entitlements_source_ref_unique_idx");
  });

  it("defines additive Prepaid Points schema & service-role-only RPCs in migration 035", () => {
    const sql = readFileSync("supabase/migrations/035_reseller_points_system.sql", "utf8");
    expect(sql).toContain("create table if not exists public.reseller_point_accounts");
    expect(sql).toContain("create table if not exists public.reseller_point_ledger");
    expect(sql).toContain("create table if not exists public.reseller_point_packages");
    expect(sql).toContain("create table if not exists public.reseller_point_orders");
    expect(sql).toContain("reseller_point_grant");
    expect(sql).toContain("reseller_point_deduct_adjustment");
    expect(sql).toContain("reseller_point_reserve");
    expect(sql).toContain("reseller_point_consume");
    expect(sql).toContain("reseller_point_release");
    expect(sql).toContain("IDEMPOTENCY_KEY_CONFLICT");
    expect(sql).toContain("INSUFFICIENT_RESELLER_POINTS");
    expect(sql).toContain("RESELLER_NOT_APPROVED");
    expect(sql).toContain("WORKSPACE_SUSPENDED");
    expect(sql).not.toMatch(/drop\s+table\s+(if\s+exists\s+)?public\.reseller_credit_/i);
  });

  it("enforces unified 4-destination reseller workspace navigation using Prepaid Points without CRM, orders, margin, or legacy pricing", () => {
    const shell = readFileSync("src/components/dashboard/WorkspaceHeader.tsx", "utf8");
    const client = readFileSync("src/components/business/BusinessDashboardClient.tsx", "utf8");
    for (const label of ['"Beranda"', '"Undangan"', '"Poin"', '"Akun"']) {
      expect(shell).toContain(label);
    }
    expect(client).toContain("WorkspaceShell");
    expect(client).toContain("Buat undangan baru");
    expect(client).toContain("Cara kerja sistem poin");
    expect(client).toContain("Profil usaha");
    expect(client).not.toContain("WhiteLabelSettingsPanel");
    expect(client).not.toContain("MarginSimulatorClient");
    expect(client).not.toContain("/api/business/customers");
    expect(client).not.toContain("/api/business/orders");
    expect(client).not.toContain("/api/business/domains");
    expect(client).not.toContain("RESELLER_CREDIT_PRICING");
    expect(client).not.toContain("Rp25.000");
    expect(client).not.toContain("Rp45.000");
  });

  it("removes Basic/Premium publish fee copy from reseller marketing, dialog, points panel, and publish page", () => {
    const files = [
      "app/business/page.tsx",
      "src/components/business/ResellerPointsPanel.tsx",
      "src/components/business/ResellerPublishDialog.tsx",
      "src/components/business/ResellerPublishPageClient.tsx",
      "src/components/business/BusinessOnboardingClient.tsx",
    ];
    for (const path of files) {
      const src = readFileSync(path, "utf8");
      expect(src, `${path} should not contain Rp25.000`).not.toContain("Rp25.000");
      expect(src, `${path} should not contain Rp45.000`).not.toContain("Rp45.000");
      expect(src, `${path} should not reference RESELLER_CREDIT_PRICING`).not.toContain(
        "RESELLER_CREDIT_PRICING"
      );
      expect(src, `${path} should not call legacy /api/business/credits/publish`).not.toContain(
        "/api/business/credits/publish"
      );
    }
  });

  it("keeps self-activation disabled in legacy activateResellerProfile", () => {
    const src = readFileSync("src/modules/reseller/supabase-reseller.ts", "utf8");
    expect(src).toContain("Aktivasi reseller mandiri dinonaktifkan");
  });

  it("keeps /share/edit/[token] free of points, credit, platform fee, or KalaNikah payment copy", () => {
    const pageSrc = readFileSync("app/share/edit/[token]/page.tsx", "utf8").toLowerCase();
    const clientSrc = readFileSync(
      "src/components/business/CustomerAssistedEditorClient.tsx",
      "utf8"
    ).toLowerCase();
    for (const term of [
      "rp25.000",
      "rp45.000",
      "kredit",
      "top-up",
      "biaya platform",
      "poin",
      "reseller_point",
    ]) {
      const pattern = new RegExp(`\\b${term.replace(/\./g, "\\.")}\\b`, "i");
      expect(pageSrc, `page should not contain term "${term}"`).not.toMatch(pattern);
      expect(clientSrc, `client should not contain term "${term}"`).not.toMatch(pattern);
    }
  });
});

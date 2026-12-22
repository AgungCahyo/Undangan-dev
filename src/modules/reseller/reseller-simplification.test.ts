import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildResellerCreditIdempotencyKey,
  getResellerPublishCostIdr,
  validateResellerTopupAmount,
} from "./credit-helpers";

describe("simplified reseller system invariants", () => {
  it("preserves exact reseller credit platform costs (Basic Rp25.000, Premium Rp45.000)", () => {
    expect(getResellerPublishCostIdr("basic")).toBe(25000);
    expect(getResellerPublishCostIdr("premium")).toBe(45000);
  });

  it("validates top-up amounts and builds deterministic idempotency keys", () => {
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

  it("enforces exactly 6 reseller menus without CRM, orders, margin, or white-label UI", () => {
    const client = readFileSync("src/components/business/BusinessDashboardClient.tsx", "utf8");
    for (const label of [
      '"Ringkasan"',
      '"Undangan"',
      '"Buat Undangan"',
      '"Kredit"',
      '"Harga Layanan"',
      '"Profil Reseller"',
    ]) {
      expect(client).toContain(label);
    }
    expect(client).not.toContain("WhiteLabelSettingsPanel");
    expect(client).not.toContain("MarginSimulatorClient");
    expect(client).not.toContain("/api/business/customers");
    expect(client).not.toContain("/api/business/orders");
    expect(client).not.toContain("/api/business/domains");
  });

  it("keeps self-activation disabled in legacy activateResellerProfile", () => {
    const src = readFileSync("src/modules/reseller/supabase-reseller.ts", "utf8");
    expect(src).toContain("Aktivasi reseller mandiri dinonaktifkan");
  });

  it("keeps /share/edit/[token] free of credit, platform fee, or KalaNikah payment copy", () => {
    const pageSrc = readFileSync("app/share/edit/[token]/page.tsx", "utf8").toLowerCase();
    const clientSrc = readFileSync("src/components/business/CustomerAssistedEditorClient.tsx", "utf8").toLowerCase();
    for (const term of ["rp25.000", "rp45.000", "kredit", "top-up", "biaya platform"]) {
      expect(pageSrc).not.toContain(term);
      expect(clientSrc).not.toContain(term);
    }
  });
});

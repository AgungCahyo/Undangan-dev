import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Batch 1 UI dead-end fixes", () => {
  it("1. ResellerPhotoAddonsPanel shows Isi poin and reload actions, and suspended banners offer recovery actions", () => {
    const addonsSrc = readFileSync("src/components/business/ResellerPhotoAddonsPanel.tsx", "utf8");
    const pointsSrc = readFileSync("src/components/business/ResellerPointsPanel.tsx", "utf8");
    const onboardingSrc = readFileSync("src/components/business/BusinessOnboardingClient.tsx", "utf8");
    const dashboardSrc = readFileSync("src/components/business/BusinessDashboardClient.tsx", "utf8");

    expect(addonsSrc).toContain("Top-up KalaPoin");
    expect(addonsSrc).toContain("Muat ulang tarif");
    expect(addonsSrc).toContain("onTopUpPoints");
    expect(pointsSrc).toContain('id="reseller-point-packages"');
    expect(pointsSrc).toContain("onTopUpPoints={() => {");

    expect(onboardingSrc).toContain("Buka Dashboard Personal");
    expect(onboardingSrc).toContain("Muat ulang status");
    expect(dashboardSrc).toContain("Dashboard Personal");
    expect(dashboardSrc).toContain("refreshOverview()");
  });

  it("2. BillingClient highlights and scrolls to the invitation matching ?invitation=<id>", () => {
    const billingSrc = readFileSync("src/components/dashboard/billing/BillingClient.tsx", "utf8");

    expect(billingSrc).toContain("id={`billing-invitation-${inv.id}`}");
    expect(billingSrc).toContain("billing-invitation-${initialInvitationId}");
    expect(billingSrc).toContain("scrollIntoView");
    expect(billingSrc).toContain("Undangan dipilih");
  });

  it("3. PublishConfirmationClient calculates bundle savings dynamically from catalog prices", () => {
    const publishSrc = readFileSync(
      "src/components/dashboard/billing/PublishConfirmationClient.tsx",
      "utf8"
    );

    expect(publishSrc).not.toContain("hemat Rp9.000");
    expect(publishSrc).toContain("photoBoothPkg.priceIdr + photoWallPkg.priceIdr");
    expect(publishSrc).toContain("bundleSavingsIdr > 0");
    expect(publishSrc).toContain("hemat ${formatIdr(bundleSavingsIdr)}");
  });

  it("4. BillingClient provides reload action when photo add-on catalog is not loaded", () => {
    const billingSrc = readFileSync("src/components/dashboard/billing/BillingClient.tsx", "utf8");

    expect(billingSrc).toContain("Katalog add-on PhotoBooth dan PhotoWall saat ini belum dimuat dari server.");
    expect(billingSrc).toContain("Muat ulang halaman");
    expect(billingSrc).toContain("router.refresh()");
  });

  it("5. BusinessDashboardClient reminds reseller to fill business WhatsApp when creating a client share link", () => {
    const dashboardSrc = readFileSync("src/components/business/BusinessDashboardClient.tsx", "utf8");

    expect(dashboardSrc).toContain("!whatsapp.trim()");
    expect(dashboardSrc).toContain("Nomor WhatsApp usaha belum diisi.");
    expect(dashboardSrc).toContain("Isi di Profil Usaha");
    expect(dashboardSrc).toContain('setView("profile")');
  });

  it("6. InvitationWorkspaceClient standardizes Tayangkan -> Terbitkan and ResellerPointsPanel links to readiness checklist", () => {
    const workspaceSrc = readFileSync(
      "src/components/dashboard/InvitationWorkspaceClient.tsx",
      "utf8"
    );
    const pointsSrc = readFileSync("src/components/business/ResellerPointsPanel.tsx", "utf8");

    expect(workspaceSrc).not.toContain('"Tayangkan"');
    expect(workspaceSrc).not.toContain('"Menayangkan..."');
    expect(workspaceSrc).toContain('"Terbitkan"');
    expect(workspaceSrc).toContain('"Menerbitkan..."');
    expect(pointsSrc).toContain("/dashboard/${selectedInvitation.id}/publish");
    expect(pointsSrc).toContain("Cek kesiapan");
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  extractAuthTemplateParam,
  resolvePostAuthTemplateDestination,
} from "@/src/lib/safe-redirect";
import { deriveShareLinkHandoffState } from "@/src/modules/reseller/edit-link-scopes";

describe("Point 1: template auth redirect preserves ?template= and splits new vs returning users", () => {
  it("extracts template only from /onboarding and /dashboard paths", () => {
    expect(extractAuthTemplateParam("/onboarding?template=editorial-gold")).toBe(
      "editorial-gold"
    );
    expect(extractAuthTemplateParam("/dashboard?template=minimal-noir")).toBe(
      "minimal-noir"
    );
    expect(extractAuthTemplateParam("/business/dashboard?template=editorial-gold")).toBeNull();
    expect(extractAuthTemplateParam("/dashboard")).toBeNull();
    expect(extractAuthTemplateParam("/onboarding?template=   ")).toBeNull();
  });

  it("routes new users to /onboarding?template= and returning users to /dashboard?template=", () => {
    expect(resolvePostAuthTemplateDestination("/dashboard?template=editorial-gold", false)).toBe(
      "/onboarding?template=editorial-gold"
    );
    expect(resolvePostAuthTemplateDestination("/onboarding?template=editorial-gold", false)).toBe(
      "/onboarding?template=editorial-gold"
    );
    expect(resolvePostAuthTemplateDestination("/onboarding?template=editorial-gold", true)).toBe(
      "/dashboard?template=editorial-gold"
    );
    expect(resolvePostAuthTemplateDestination("/dashboard?template=editorial-gold", true)).toBe(
      "/dashboard?template=editorial-gold"
    );
    expect(resolvePostAuthTemplateDestination("/business/dashboard?tab=points", false)).toBe(
      "/business/dashboard?tab=points"
    );
  });

  it("wires /login, /register, /api/auth/login, and /auth/callback to template routing", () => {
    const loginPage = readFileSync("app/login/page.tsx", "utf8");
    const registerPage = readFileSync("app/register/page.tsx", "utf8");
    const loginApi = readFileSync("app/api/auth/login/route.ts", "utf8");
    const callbackApi = readFileSync("app/auth/callback/route.ts", "utf8");

    expect(loginPage).toContain("`/onboarding?template=${encodeURIComponent(sp.template)}`");
    expect(loginPage).toContain("resolvePostAuthTemplateDestination");
    expect(registerPage).toContain("resolvePostAuthTemplateDestination");
    expect(loginApi).toContain("resolvePostAuthTemplateDestination");
    expect(callbackApi).toContain("resolvePostAuthTemplateDestination");
  });
});

describe("Point 2: ResellerPublishDialog exposes 'Top-up KalaPoin' link when balance is insufficient", () => {
  it("renders a Link to /business/dashboard?tab=points and supports same-page tab switch", () => {
    const dialogSrc = readFileSync("src/components/business/ResellerPublishDialog.tsx", "utf8");
    const dashSrc = readFileSync("src/components/business/BusinessDashboardClient.tsx", "utf8");

    expect(dialogSrc).toContain('href="/business/dashboard?tab=points"');
    expect(dialogSrc).toContain("Top-up KalaPoin");
    expect(dialogSrc).toContain("insufficientPoints && !isSuspended");
    expect(dialogSrc).toContain("onTopUpPoints?.()");
    expect(dashSrc).toContain("onTopUpPoints={() => {");
    expect(dashSrc).toContain('setView("points")');
  });
});

describe("Point 3: /share/edit expired links show reseller name + WA; revoked/invalid stay generic", () => {
  it("returns expiredPartner only for non-revoked expired links and keeps generic errors elsewhere", () => {
    const resellerSrc = readFileSync("src/modules/reseller/supabase-reseller.ts", "utf8");
    const pageSrc = readFileSync("app/share/edit/[token]/page.tsx", "utf8");

    // Revoked branch must NOT attach expiredPartner
    const revokedBlockMatch = resellerSrc.match(/if \(revokedAt\) \{[\s\S]*?\}/);
    expect(revokedBlockMatch?.[0] ?? "").toContain("Tautan pengisian data sudah kedaluwarsa atau dicabut.");
    expect(revokedBlockMatch?.[0] ?? "").not.toContain("expiredPartner");

    // Both fixed and event_plus_30 expiry checks resolve partner contact
    expect(resellerSrc.match(/resolveExpiredPartnerContact\(/g)?.length ?? 0).toBeGreaterThanOrEqual(3);

    // Page displays business name + WA button for expiredPartner, generic copy otherwise
    expect(pageSrc).toContain("Tautan sudah kedaluwarsa");
    expect(pageSrc).toContain("expiredPartner.displayName");
    expect(pageSrc).toContain("Hubungi lewat WhatsApp");
    expect(pageSrc).toContain("buildManualWhatsAppUrl");
    expect(pageSrc).toContain("Tautan tidak tersedia");
  });
});

describe("Point 4: edits after handoff display 'Diperbarui setelah diserahkan'", () => {
  it("derives updated_after_submit accurately from submittedAt and lastUsedAt", () => {
    expect(deriveShareLinkHandoffState(null, "2026-12-30T12:00:00.000Z")).toBe("none");
    expect(
      deriveShareLinkHandoffState("2026-12-30T12:00:00.000Z", "2026-12-30T11:59:00.000Z")
    ).toBe("submitted");
    expect(
      deriveShareLinkHandoffState("2026-12-30T12:00:00.000Z", "2026-12-30T12:00:00.000Z")
    ).toBe("submitted");
    expect(
      deriveShareLinkHandoffState("2026-12-30T12:00:00.000Z", "2026-12-30T12:01:00.000Z")
    ).toBe("updated_after_submit");
  });

  it("displays 'Diperbarui setelah diserahkan' across client editor and reseller views", () => {
    const clientSrc = readFileSync("src/components/business/CustomerAssistedEditorClient.tsx", "utf8");
    const dashSrc = readFileSync("src/components/business/BusinessDashboardClient.tsx", "utf8");
    const cardSrc = readFileSync("src/components/business/ResellerInvitationCard.tsx", "utf8");
    const detailSrc = readFileSync("src/components/business/ResellerInvitationDetail.tsx", "utf8");

    expect(clientSrc).toContain("Diperbarui setelah diserahkan");
    expect(clientSrc).not.toContain("setSubmittedAt(null)");
    expect(dashSrc).toContain("Diperbarui setelah diserahkan");
    expect(cardSrc).toContain("Diperbarui setelah diserahkan");
    expect(detailSrc).toContain("Diperbarui setelah diserahkan");
  });
});

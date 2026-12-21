import { describe, expect, it } from "vitest";
import { TEMPLATE_CATALOG } from "@/src/modules/invitations/templates-catalog";
import {
  applyPartnerTemplateSettings,
  buildDnsTxtVerificationValue,
  extractManagedBrandingPath,
  extractNormalizedHostname,
  isPlatformHostname,
  isSafeBrandingLogoUrl,
  isValidHexColor,
  matchesDnsTxtVerificationRecord,
  type TenantTemplateSettingRow,
} from "./domain-helpers";

describe("whitelabel domain helpers", () => {
  describe("extractNormalizedHostname", () => {
    it("normalizes uppercase hostnames, strips ports, trailing dots, and forwarded chains", () => {
      expect(extractNormalizedHostname("Undangan.StudioBahagia.COM:443")).toBe(
        "undangan.studiobahagia.com"
      );
      expect(
        extractNormalizedHostname("undangan.studiobahagia.com., proxy.internal:8080")
      ).toBe("undangan.studiobahagia.com");
    });

    it("rejects empty values, localhost, and raw IP addresses", () => {
      expect(extractNormalizedHostname("")).toBeNull();
      expect(extractNormalizedHostname(null)).toBeNull();
      expect(extractNormalizedHostname("localhost:3000")).toBeNull();
      expect(extractNormalizedHostname("127.0.0.1")).toBeNull();
      expect(extractNormalizedHostname("[::1]:3000")).toBeNull();
    });
  });

  describe("matchesDnsTxtVerificationRecord", () => {
    const token = "a1b2c3d4e5f60718293a4b5c6d7e8f90";

    it("matches chunked TXT records returned by dns.resolveTxt", () => {
      const fullValue = buildDnsTxtVerificationValue(token);
      const mid = Math.floor(fullValue.length / 2);
      const records = [
        ["v=spf1 -all"],
        [fullValue.slice(0, mid), fullValue.slice(mid)],
      ];
      expect(matchesDnsTxtVerificationRecord(records, token)).toBe(true);
    });

    it("rejects mismatched values, partial tokens, or short tokens", () => {
      expect(matchesDnsTxtVerificationRecord([["kalanikah-verify=wrong"]], token)).toBe(false);
      expect(
        matchesDnsTxtVerificationRecord([[`${buildDnsTxtVerificationValue(token)}-extra`]], token)
      ).toBe(false);
      expect(
        matchesDnsTxtVerificationRecord([[buildDnsTxtVerificationValue("short")]], "short")
      ).toBe(false);
    });
  });

  describe("branding validators", () => {
    it("allows empty or http(s) logo URLs and blocks javascript:/data:/relative URLs", () => {
      expect(isSafeBrandingLogoUrl("")).toBe(true);
      expect(isSafeBrandingLogoUrl("https://cdn.studiobahagia.com/logo.png")).toBe(true);
      expect(isSafeBrandingLogoUrl("http://cdn.studiobahagia.com/logo.png")).toBe(true);
      expect(isSafeBrandingLogoUrl("javascript:alert(1)")).toBe(false);
      expect(isSafeBrandingLogoUrl("data:image/svg+xml,<svg/>")).toBe(false);
      expect(isSafeBrandingLogoUrl("/relative/logo.png")).toBe(false);
    });

    it("accepts empty or strict 6-digit hex colors", () => {
      expect(isValidHexColor("")).toBe(true);
      expect(isValidHexColor("#6F5E4F")).toBe(true);
      expect(isValidHexColor("#abcdef")).toBe(true);
      expect(isValidHexColor("#fff")).toBe(false);
      expect(isValidHexColor("red")).toBe(false);
      expect(isValidHexColor("6F5E4F")).toBe(false);
    });
  });

  describe("applyPartnerTemplateSettings", () => {
    it("filters disabled templates, applies custom label/price/order, and does not mutate input", () => {
      const firstKey = TEMPLATE_CATALOG[0].key;
      const secondKey = TEMPLATE_CATALOG[1].key;
      const originalFirstLabel = TEMPLATE_CATALOG[0].label;

      const settings: TenantTemplateSettingRow[] = [
        {
          templateKey: firstKey,
          isEnabled: false,
          displayOrder: 0,
          customLabel: "Disembunyikan",
          customPriceIdr: 100000,
        },
        {
          templateKey: secondKey,
          isEnabled: true,
          displayOrder: 0,
          customLabel: "Koleksi Eksklusif Partner",
          customPriceIdr: 250000,
        },
      ];

      const publicCatalog = applyPartnerTemplateSettings(TEMPLATE_CATALOG, settings);
      expect(publicCatalog.some((item) => item.key === firstKey)).toBe(false);
      expect(publicCatalog[0]?.key).toBe(secondKey);
      expect(publicCatalog[0]?.label).toBe("Koleksi Eksklusif Partner");
      expect(publicCatalog[0]?.customPriceIdr).toBe(250000);
      expect(TEMPLATE_CATALOG[0].label).toBe(originalFirstLabel);

      const adminPreview = applyPartnerTemplateSettings(TEMPLATE_CATALOG, settings, {
        includeDisabled: true,
      });
      expect(adminPreview.length).toBe(TEMPLATE_CATALOG.length);
      expect(adminPreview.find((item) => item.key === firstKey)?.isEnabled).toBe(false);
    });
  });

  describe("isPlatformHostname", () => {
    it("identifies platform and preview hostnames vs partner domains", () => {
      expect(isPlatformHostname("kalanikah.id")).toBe(true);
      expect(isPlatformHostname("www.kalanikah.id")).toBe(true);
      expect(isPlatformHostname("demo-app.run.app")).toBe(true);
      expect(isPlatformHostname("preview.vercel.app")).toBe(true);
      expect(isPlatformHostname("undangan.studiobahagia.com")).toBe(false);
      expect(
        isPlatformHostname("app.customplatform.id", ["app.customplatform.id"])
      ).toBe(true);
    });
  });

  describe("extractManagedBrandingPath", () => {
    const wsA = "11111111-1111-4111-8111-111111111111";
    const wsB = "22222222-2222-4222-8222-222222222222";

    it("extracts storage path only for the owning workspace branding prefix", () => {
      const ownUrl = `https://example.supabase.co/storage/v1/object/public/invitation-media/tenants/${wsA}/branding/logo-abc.png?v=1`;
      expect(extractManagedBrandingPath(ownUrl, wsA)).toBe(
        `tenants/${wsA}/branding/logo-abc.png`
      );
      expect(extractManagedBrandingPath(ownUrl, wsB)).toBeNull();
    });

    it("rejects external URLs, path traversal, and nested subpaths", () => {
      expect(extractManagedBrandingPath("https://cdn.brand.com/logo.png", wsA)).toBeNull();
      expect(
        extractManagedBrandingPath(
          `https://example.supabase.co/storage/v1/object/public/invitation-media/tenants/${wsA}/branding/..%2Fsecret.png`,
          wsA
        )
      ).toBeNull();
      expect(
        extractManagedBrandingPath(
          `https://example.supabase.co/storage/v1/object/public/invitation-media/tenants/${wsA}/branding/sub/logo.png`,
          wsA
        )
      ).toBeNull();
    });
  });
});

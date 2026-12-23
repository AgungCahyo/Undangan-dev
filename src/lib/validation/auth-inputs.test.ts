import { describe, expect, it } from "vitest";
import {
  buildPublicOrigin,
  forgotPasswordInputSchema,
  loginInputSchema,
  mapSupabaseAuthError,
  onboardingInputSchema,
  registerInputSchema,
  resetPasswordInputSchema,
} from "./auth-inputs";
import { isSameOriginRequest } from "@/src/server/origin";
import { safeAuthNextPath, safeRedirectPath } from "@/src/lib/safe-redirect";

describe("auth validation schemas", () => {
  it("validates registration with strong password and matching confirmation", () => {
    const ok = registerInputSchema.safeParse({
      fullName: "  Nadia   Putri ",
      email: "  NADIA@Example.com ",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.fullName).toBe("Nadia Putri");
      expect(ok.data.email).toBe("nadia@example.com");
    }

    const mismatch = registerInputSchema.safeParse({
      fullName: "Nadia Putri",
      email: "nadia@example.com",
      password: "Password123",
      confirmPassword: "Password999",
    });
    expect(mismatch.success).toBe(false);

    const noDigit = registerInputSchema.safeParse({
      fullName: "Nadia Putri",
      email: "nadia@example.com",
      password: "PasswordOnly",
      confirmPassword: "PasswordOnly",
    });
    expect(noDigit.success).toBe(false);

    const tooShort = registerInputSchema.safeParse({
      fullName: "Nadia Putri",
      email: "nadia@example.com",
      password: "Pass1",
      confirmPassword: "Pass1",
    });
    expect(tooShort.success).toBe(false);
  });

  it("normalizes login and forgot-password email inputs", () => {
    const loginRes = loginInputSchema.safeParse({
      email: " USER@Domain.ID ",
      password: "x",
    });
    expect(loginRes.success).toBe(true);
    if (loginRes.success) expect(loginRes.data.email).toBe("user@domain.id");

    expect(forgotPasswordInputSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
    expect(forgotPasswordInputSchema.safeParse({ email: "user@domain.id" }).success).toBe(true);
  });

  it("validates reset-password confirmation and strength", () => {
    expect(
      resetPasswordInputSchema.safeParse({
        password: "NewPassword1",
        confirmPassword: "NewPassword1",
      }).success
    ).toBe(true);

    expect(
      resetPasswordInputSchema.safeParse({
        password: "NewPassword1",
        confirmPassword: "OtherPassword1",
      }).success
    ).toBe(false);
  });

  it("validates onboarding slug and wedding date", () => {
    expect(
      onboardingInputSchema.safeParse({
        fullName: "Rina Sari",
        workspaceName: "Rina & Bagas",
        createFirstInvitation: true,
        invitationTitle: "Rina & Bagas",
        invitationSlug: "rina-bagas-2027",
        weddingDate: "2027-06-20",
      }).success
    ).toBe(true);

    expect(
      onboardingInputSchema.safeParse({
        fullName: "Rina Sari",
        workspaceName: "Rina & Bagas",
        createFirstInvitation: true,
        invitationTitle: "Rina & Bagas",
        invitationSlug: "INVALID SLUG!",
        weddingDate: "2027-06-20",
      }).success
    ).toBe(false);

    expect(
      onboardingInputSchema.safeParse({
        fullName: "Rina Sari",
        workspaceName: "Rina & Bagas",
        weddingDate: "20/06/2027",
      }).success
    ).toBe(false);
  });

  it("maps Supabase auth errors to clear Indonesian messages", () => {
    expect(mapSupabaseAuthError("Invalid login credentials", "login")).toContain("tidak sesuai");
    expect(mapSupabaseAuthError("Email not confirmed", "login")).toContain("belum diverifikasi");
    expect(mapSupabaseAuthError("User already registered", "register")).toContain("sudah terdaftar");
    expect(mapSupabaseAuthError("Token has expired or is invalid", "reset")).toContain("kedaluwarsa");
    expect(mapSupabaseAuthError("Too many requests", "login")).toContain("Terlalu banyak");
    expect(mapSupabaseAuthError("New password should be different from the old password", "reset")).toContain(
      "berbeda"
    );
    expect(mapSupabaseAuthError("access_denied: user cancelled", "oauth")).toContain("dibatalkan");
    expect(mapSupabaseAuthError("Unsupported provider: provider is not enabled", "oauth")).toContain(
      "belum diaktifkan"
    );
    expect(mapSupabaseAuthError("identity_already_exists", "oauth")).toContain("metode masuk lain");
    expect(mapSupabaseAuthError("invalid request: code verifier not found", "oauth")).toContain(
      "kedaluwarsa"
    );
    expect(mapSupabaseAuthError("unexpected google failure", "oauth")).toContain("Google");
    expect(mapSupabaseAuthError("User already registered", "oauth")).toContain("metode masuk lain");
  });
});

describe("safeRedirectPath & safeAuthNextPath", () => {
  it("blocks open redirects, backslashes, control chars, and encoded slashes", () => {
    expect(safeRedirectPath("https://evil.example/steal", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("//evil.example", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/\\evil.example", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/%2fevil.example", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/%5cevil.example", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/dashboard\r\nSet-Cookie: bad=1", "/dashboard")).toBe("/dashboard");
    expect(safeRedirectPath("/dashboard?tab=invitations", "/dashboard")).toBe(
      "/dashboard?tab=invitations"
    );
  });

  it("prevents redirect loops back into auth endpoints", () => {
    expect(safeAuthNextPath("/login", "/dashboard")).toBe("/dashboard");
    expect(safeAuthNextPath("/login?next=/dashboard", "/dashboard")).toBe("/dashboard");
    expect(safeAuthNextPath("/register", "/dashboard")).toBe("/dashboard");
    expect(safeAuthNextPath("/auth/callback?code=123", "/dashboard")).toBe("/dashboard");
    expect(safeAuthNextPath("/forgot-password", "/dashboard")).toBe("/dashboard");
    expect(safeAuthNextPath("/api/auth/logout", "/dashboard")).toBe("/dashboard");
    expect(safeAuthNextPath("/business/dashboard?tab=points", "/dashboard")).toBe(
      "/business/dashboard?tab=points"
    );
  });
});

describe("isSameOriginRequest", () => {
  it("accepts matching Host / X-Forwarded-Host and rejects cross-origin", () => {
    const same = new Request("https://app.kalanikah.id/api/auth/login", {
      method: "POST",
      headers: {
        origin: "https://app.kalanikah.id",
        "x-forwarded-host": "app.kalanikah.id",
      },
    });
    expect(isSameOriginRequest(same)).toBe(true);

    const cross = new Request("https://app.kalanikah.id/api/auth/login", {
      method: "POST",
      headers: {
        origin: "https://evil.example",
        host: "app.kalanikah.id",
      },
    });
    expect(isSameOriginRequest(cross)).toBe(false);

    const noOrigin = new Request("https://app.kalanikah.id/api/auth/login", {
      method: "POST",
      headers: { host: "app.kalanikah.id" },
    });
    expect(isSameOriginRequest(noOrigin)).toBe(true);
  });
});

describe("buildPublicOrigin", () => {
  it("prefers x-forwarded-host, then Host, and never emits 0.0.0.0", () => {
    const proxied = new Request("http://0.0.0.0:3000/auth/callback", {
      headers: {
        "x-forwarded-host": "ais-dev.example.run.app",
        "x-forwarded-proto": "https",
        host: "0.0.0.0:3000",
      },
    });
    expect(buildPublicOrigin(proxied)).toBe("https://ais-dev.example.run.app");

    const viaHost = new Request("http://0.0.0.0:3000/auth/callback", {
      headers: {
        host: "preview.kalanikah.id",
      },
    });
    expect(buildPublicOrigin(viaHost)).toBe("https://preview.kalanikah.id");

    const fallback = new Request("http://0.0.0.0:3000/auth/callback", {
      headers: {
        host: "0.0.0.0:3000",
      },
    });
    expect(buildPublicOrigin(fallback)).toBe("http://localhost:3000");
  });
});

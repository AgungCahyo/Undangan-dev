import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { isMissingSubmittedAtColumnError, isMissingTokenCipherColumnError } from "./sync-link-expiry";
import {
  decryptEditShareToken,
  encryptEditShareToken,
  generateEditShareToken,
} from "./share-token";
import { deriveShareLinkHandoffState } from "./edit-link-scopes";
import { buildManualWhatsAppUrl } from "@/src/modules/guests/message-template";

const { mockMarkShareLinkSubmittedViaEditToken } = vi.hoisted(() => ({
  mockMarkShareLinkSubmittedViaEditToken: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/src/server/rate-limit", () => ({
  enforceRateLimit: () => null,
}));

vi.mock("@/src/modules/reseller/supabase-reseller", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/src/modules/reseller/supabase-reseller")>();
  return {
    ...actual,
    markShareLinkSubmittedViaEditToken: mockMarkShareLinkSubmittedViaEditToken,
  };
});

import { POST as submitPost } from "@/app/api/share/edit/[token]/submit/route";

const routeCtx = {
  params: Promise.resolve({ token: "valid_token_string_1234567890123456789012" }),
};

describe("share link client handoff ('Selesai & Serahkan')", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 200 with submittedAt and no-index headers when handoff succeeds", async () => {
    const submittedAt = "2026-12-30T10:15:00.000Z";
    mockMarkShareLinkSubmittedViaEditToken.mockResolvedValue({
      ok: true,
      data: { submittedAt },
    });

    const res = await submitPost(
      new Request("https://example.test/api/share/edit/t/submit", { method: "POST" }),
      routeCtx
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    const json = (await res.json()) as { ok: boolean; submittedAt: string };
    expect(json).toEqual({ ok: true, submittedAt });
  });

  it("propagates 403 when token lacks content/media scope or is revoked/expired", async () => {
    mockMarkShareLinkSubmittedViaEditToken.mockResolvedValue({
      ok: false,
      status: 403,
      error: "Tautan ini tidak memiliki izin untuk menyerahkan data undangan.",
    });

    const res = await submitPost(
      new Request("https://example.test/api/share/edit/t/submit", { method: "POST" }),
      routeCtx
    );
    expect(res.status).toBe(403);
  });

  it("propagates 404 when token does not exist", async () => {
    mockMarkShareLinkSubmittedViaEditToken.mockResolvedValue({
      ok: false,
      status: 404,
      error: "Tautan pengisian data tidak ditemukan.",
    });

    const res = await submitPost(
      new Request("https://example.test/api/share/edit/t/submit", { method: "POST" }),
      routeCtx
    );
    expect(res.status).toBe(404);
  });

  it("detects missing client_submitted_at column errors for pre-migration fallback", () => {
    expect(
      isMissingSubmittedAtColumnError({
        code: "42703",
        message: 'column invitation_edit_links.client_submitted_at does not exist',
      })
    ).toBe(true);
    expect(
      isMissingSubmittedAtColumnError({
        code: "PGRST204",
        message: "Could not find the 'client_submitted_at' column of 'invitation_edit_links'",
      })
    ).toBe(true);
    expect(
      isMissingSubmittedAtColumnError({
        code: "42703",
        message: "column invitation_edit_links.expiry_mode does not exist",
      })
    ).toBe(false);
    expect(isMissingSubmittedAtColumnError(null)).toBe(false);
  });

  it("enforces token+invitation scoping, preserves client_submitted_at on edit, and additive migration 051", () => {
    const src = readFileSync("src/modules/reseller/supabase-reseller.ts", "utf8");
    expect(src).toContain('canUseEditLinkScope(resolved.data.scopes, "content")');
    expect(src).toContain('canUseEditLinkScope(resolved.data.scopes, "media")');
    expect(src).toContain('.update({ client_submitted_at: now, last_used_at: now })');
    expect(src).toContain('.eq("id", resolved.data.linkId)');
    expect(src).toContain('.eq("invitation_id", resolved.data.invitationId)');
    expect(src).not.toContain('client_submitted_at: null');
    expect(src.match(/resetShareLinkSubmittedState\(/g)?.length ?? 0).toBeGreaterThanOrEqual(3);

    expect(deriveShareLinkHandoffState(null, null)).toBe("none");
    expect(deriveShareLinkHandoffState("2026-12-30T10:00:00.000Z", null)).toBe("submitted");
    expect(
      deriveShareLinkHandoffState("2026-12-30T10:00:00.000Z", "2026-12-30T10:00:00.000Z")
    ).toBe("submitted");
    expect(
      deriveShareLinkHandoffState("2026-12-30T10:00:00.000Z", "2026-12-30T10:05:00.000Z")
    ).toBe("updated_after_submit");

    const mig = readFileSync(
      "supabase/migrations/051_share_link_client_submitted_at.sql",
      "utf8"
    );
    const executableSql = mig
      .split("\n")
      .filter((line) => !line.trimStart().startsWith("--"))
      .join("\n");
    expect(executableSql).toContain("ADD COLUMN IF NOT EXISTS client_submitted_at timestamptz NULL");
    expect(executableSql).not.toMatch(/drop\s+table/i);
    expect(executableSql).not.toMatch(/alter\s+table.*drop\s+column/i);
  });

  it("builds safe WhatsApp handoff URL normalized to 62 format", () => {
    const url = buildManualWhatsAppUrl({
      phone: "0812-3456-7890",
      message: "Halo Tim Studio, data sudah siap.",
    });
    expect(url.startsWith("https://wa.me/6281234567890?text=")).toBe(true);
  });

  it("encrypts and decrypts reseller edit share tokens with AES-256-GCM and rejects tampering", () => {
    const prevKey = process.env.EDIT_LINK_ENCRYPTION_KEY;
    process.env.EDIT_LINK_ENCRYPTION_KEY = "test-only-encryption-secret-for-vitest";
    try {
      const { token } = generateEditShareToken();
      const cipher = encryptEditShareToken(token);
      expect(cipher).toBeTruthy();
      expect(cipher).not.toContain(token);
      expect(cipher?.startsWith("v1:")).toBe(true);
      expect(decryptEditShareToken(cipher)).toBe(token);

      // Tamper with ciphertext segment
      const parts = cipher!.split(":");
      const flipped = parts[3]!.slice(0, -1) + (parts[3]!.endsWith("A") ? "B" : "A");
      expect(decryptEditShareToken(`${parts[0]}:${parts[1]}:${parts[2]}:${flipped}`)).toBeNull();
      expect(decryptEditShareToken("invalid-format")).toBeNull();
    } finally {
      if (prevKey === undefined) {
        delete process.env.EDIT_LINK_ENCRYPTION_KEY;
      } else {
        process.env.EDIT_LINK_ENCRYPTION_KEY = prevKey;
      }
    }

    expect(
      isMissingTokenCipherColumnError({
        code: "42703",
        message: "column invitation_edit_links.token_cipher does not exist",
      })
    ).toBe(true);
    expect(
      isMissingTokenCipherColumnError({
        code: "PGRST204",
        message: "Could not find the 'token_cipher' column of 'invitation_edit_links'",
      })
    ).toBe(true);
    expect(
      isMissingTokenCipherColumnError({
        code: "42703",
        message: "column invitation_edit_links.client_submitted_at does not exist",
      })
    ).toBe(false);
  });
});

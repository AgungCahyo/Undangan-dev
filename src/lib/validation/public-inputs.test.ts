import { describe, expect, it } from "vitest";
import {
  guestLinkCreateItemSchema,
  guestLinkPatchSchema,
  guestViewSchema,
  isSafeHttpOrRelativeUrl,
  validatePhotoSubmissionPath,
  wishInputSchema,
} from "./public-inputs";

const PHOTO_ID = "11111111-1111-4111-8111-111111111111";
const INV_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_ID = "33333333-3333-4333-8333-333333333333";

describe("wishInputSchema", () => {
  it("normalizes whitespace and accepts valid wishes", () => {
    const res = wishInputSchema.safeParse({
      name: "  Budi   Santoso  ",
      message: "  Selamat menempuh hidup baru!  ",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.name).toBe("Budi Santoso");
      expect(res.data.message).toBe("Selamat menempuh hidup baru!");
    }
  });

  it("rejects empty or oversized inputs", () => {
    expect(wishInputSchema.safeParse({ name: "   ", message: "Halo" }).success).toBe(false);
    expect(wishInputSchema.safeParse({ name: "A".repeat(61), message: "Halo" }).success).toBe(false);
    expect(wishInputSchema.safeParse({ name: "Budi", message: "A".repeat(301) }).success).toBe(false);
  });
});

describe("guestLink schemas", () => {
  it("validates guestLinkCreateItemSchema", () => {
    const ok = guestLinkCreateItemSchema.safeParse({
      slug: "budi-santoso",
      name: "  Budi   Santoso ",
    });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.name).toBe("Budi Santoso");

    expect(guestLinkCreateItemSchema.safeParse({ slug: "", name: "Budi" }).success).toBe(false);
    expect(guestLinkCreateItemSchema.safeParse({ slug: "x".repeat(201), name: "Budi" }).success).toBe(false);
    expect(guestLinkCreateItemSchema.safeParse({ slug: "budi", name: "N".repeat(121) }).success).toBe(false);
  });

  it("validates guestLinkPatchSchema", () => {
    expect(
      guestLinkPatchSchema.safeParse({
        slug: "budi-santoso",
        relation: "Teman kuliah",
        personal_note: null,
        is_featured: true,
      }).success
    ).toBe(true);
    expect(
      guestLinkPatchSchema.safeParse({
        slug: "budi-santoso",
        personal_note: "x".repeat(501),
      }).success
    ).toBe(false);
    expect(
      guestLinkPatchSchema.safeParse({
        slug: "budi-santoso",
        is_featured: "yes",
      }).success
    ).toBe(false);
  });

  it("validates guestViewSchema", () => {
    expect(guestViewSchema.safeParse({ slug: "budi-santoso" }).success).toBe(true);
    expect(guestViewSchema.safeParse({ slug: "   " }).success).toBe(false);
    expect(guestViewSchema.safeParse({ slug: "a".repeat(201) }).success).toBe(false);
  });
});

describe("validatePhotoSubmissionPath", () => {
  it("accepts matching legacy flat path", () => {
    const res = validatePhotoSubmissionPath(PHOTO_ID, `${PHOTO_ID}.jpg`);
    expect(res).toEqual({
      ok: true,
      kind: "legacy",
      id: PHOTO_ID,
      storagePath: `${PHOTO_ID}.jpg`,
      invitationId: null,
    });
  });

  it("accepts matching tenant-scoped path", () => {
    const storagePath = `invitations/${INV_ID}/photos/${PHOTO_ID}.jpg`;
    const res = validatePhotoSubmissionPath(PHOTO_ID, storagePath);
    expect(res).toEqual({
      ok: true,
      kind: "tenant",
      id: PHOTO_ID,
      storagePath,
      invitationId: INV_ID,
    });
  });

  it("rejects mismatched UUID, traversal, wrong extension, and backslashes", () => {
    expect(validatePhotoSubmissionPath(PHOTO_ID, `${OTHER_ID}.jpg`).ok).toBe(false);
    expect(
      validatePhotoSubmissionPath(PHOTO_ID, `invitations/${INV_ID}/photos/${OTHER_ID}.jpg`).ok
    ).toBe(false);
    expect(validatePhotoSubmissionPath(PHOTO_ID, `../${PHOTO_ID}.jpg`).ok).toBe(false);
    expect(validatePhotoSubmissionPath(PHOTO_ID, `${PHOTO_ID}.png`).ok).toBe(false);
    expect(
      validatePhotoSubmissionPath(PHOTO_ID, `invitations\\${INV_ID}\\photos\\${PHOTO_ID}.jpg`).ok
    ).toBe(false);
    expect(validatePhotoSubmissionPath("not-a-uuid", "not-a-uuid.jpg").ok).toBe(false);
  });
});

describe("isSafeHttpOrRelativeUrl", () => {
  it("allows http(s) and single-slash relative URLs", () => {
    expect(isSafeHttpOrRelativeUrl("https://example.com/photo.jpg")).toBe(true);
    expect(isSafeHttpOrRelativeUrl("http://localhost:3000/test")).toBe(true);
    expect(isSafeHttpOrRelativeUrl("/images/bride.jpg")).toBe(true);
  });

  it("blocks dangerous schemes, protocol-relative URLs, and blanks", () => {
    expect(isSafeHttpOrRelativeUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpOrRelativeUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpOrRelativeUrl("//evil.example/payload")).toBe(false);
    expect(isSafeHttpOrRelativeUrl("   ")).toBe(false);
  });
});

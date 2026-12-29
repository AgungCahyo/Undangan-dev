import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  buildSlugBaseFromCouple,
  buildStarterInvitationDocument,
  deriveInvitationTitle,
  INVITATION_SLUG_RE,
  RESERVED_SLUGS,
  validateInvitationSlug,
} from "./starter";
import { validateInvitationDocument } from "./schema";
import {
  createWorkspaceInvitationWithAutoSlug,
  type DashboardInvitationSummary,
} from "./supabase-repository";
import { onboardingInputSchema } from "@/src/lib/validation/auth-inputs";
import type { AuthContext } from "@/src/server/auth";

const FAKE_AUTH = {
  user: { id: "00000000-0000-0000-0000-000000000001", email: "nadia@example.com" },
  supabase: {},
} as unknown as AuthContext;

function makeSummary(slug: string, title: string): DashboardInvitationSummary {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    workspaceId: "22222222-2222-4222-8222-222222222222",
    slug,
    title,
    status: "draft",
    isLegacyRoot: false,
    primaryEventDate: null,
    eventTimezone: "Asia/Jakarta",
    draftRevisionId: "33333333-3333-4333-8333-333333333333",
    publishedRevisionId: null,
    publishedAt: null,
    updatedAt: "2026-12-28T00:00:00.000Z",
    hasUnpublishedChanges: false,
  };
}

describe("Personal Onboarding Simplification", () => {
  it("validates simplified personal onboarding payload with two names and optional date", () => {
    expect(
      onboardingInputSchema.safeParse({
        createFirstInvitation: true,
        starterKey: "editorial-gold",
        brideName: "Nadia",
        groomName: "Dimas",
        weddingDate: "2027-08-14",
      }).success
    ).toBe(true);

    expect(
      onboardingInputSchema.safeParse({
        createFirstInvitation: true,
        starterKey: "the-garden",
        brideName: "Rina",
        groomName: "Bagas",
      }).success
    ).toBe(true);

    // Missing bride or groom name rejected with friendly Indonesian message
    const noBride = onboardingInputSchema.safeParse({
      createFirstInvitation: true,
      brideName: "   ",
      groomName: "Dimas",
    });
    expect(noBride.success).toBe(false);
    if (!noBride.success) {
      expect(noBride.error.issues[0]?.message).toContain("mempelai wanita");
    }

    const noGroom = onboardingInputSchema.safeParse({
      createFirstInvitation: true,
      brideName: "Nadia",
      groomName: "",
    });
    expect(noGroom.success).toBe(false);
    if (!noGroom.success) {
      expect(noGroom.error.issues[0]?.message).toContain("mempelai pria");
    }

    // Invalid calendar date rejected cleanly
    expect(
      onboardingInputSchema.safeParse({
        createFirstInvitation: true,
        brideName: "Nadia",
        groomName: "Dimas",
        weddingDate: "2027-02-30",
      }).success
    ).toBe(false);
  });

  it("derives readable title and schema-safe non-reserved base slug from couple nicknames", () => {
    expect(deriveInvitationTitle("Nadia", "Dimas")).toBe("Nadia & Dimas");
    expect(buildSlugBaseFromCouple("Nadia", "Dimas")).toBe("nadia-dimas");

    // Indonesian accents & punctuation normalized safely
    const accented = buildSlugBaseFromCouple("Siti A'isyah", "Fajri É.");
    expect(validateInvitationSlug(accented).ok).toBe(true);

    // Reserved slug combinations receive safe non-reserved suffix
    const reserved = buildSlugBaseFromCouple("Login", "");
    expect(RESERVED_SLUGS.has(reserved)).toBe(false);
    expect(INVITATION_SLUG_RE.test(reserved)).toBe(true);

    // Very short single-char input becomes valid >=2-char slug
    const shortSlug = buildSlugBaseFromCouple("A", "");
    expect(shortSlug.length).toBeGreaterThanOrEqual(2);
    expect(validateInvitationSlug(shortSlug).ok).toBe(true);

    // Extremely long names still leave room for collision suffixes within 81 chars
    const longSlug = buildSlugBaseFromCouple("X".repeat(40), "Y".repeat(40));
    expect(longSlug.length).toBeLessThanOrEqual(70);
    expect(validateInvitationSlug(`${longSlug}-abcd`).ok).toBe(true);
  });

  it("carries selected template, couple nicknames, and optional wedding date cleanly into builder document", () => {
    const title = deriveInvitationTitle("Nadia", "Dimas");
    const withDate = buildStarterInvitationDocument({
      starterKey: "editorial-gold",
      title,
      brideName: "Nadia",
      groomName: "Dimas",
      weddingDate: "2027-08-14",
    });
    expect(validateInvitationDocument(withDate).ok).toBe(true);
    expect(withDate.template?.id).toBe("editorial-gold");
    expect(withDate.meta.title).toBe("Nadia & Dimas");
    expect(withDate.couple.bride.shortName).toBe("Nadia");
    expect(withDate.couple.groom.shortName).toBe("Dimas");
    expect(withDate.couple.displayPair).toBe("Nadia & Dimas");
    expect(withDate.wedding.date).toBe("2027-08-14");
    const evWithDate = withDate.sections.find((s) => s.type === "events");
    expect(evWithDate?.type === "events" ? evWithDate.props.items[0]?.dateISO : null).toBe(
      "2027-08-14"
    );

    const withoutDate = buildStarterInvitationDocument({
      starterKey: "the-garden",
      title: deriveInvitationTitle("Rina", "Bagas"),
      brideName: "Rina",
      groomName: "Bagas",
    });
    expect(validateInvitationDocument(withoutDate).ok).toBe(true);
    expect(withoutDate.template?.id).toBe("the-garden");
    expect(withoutDate.wedding.date).toBe("");
    expect(withoutDate.wedding.displayDate).toBe("");
    const evWithoutDate = withoutDate.sections.find((s) => s.type === "events");
    expect(evWithoutDate?.type === "events" ? evWithoutDate.props.items : null).toEqual([]);
  });

  it("retries safely on DB slug collision (409) and never retries non-collision failures", async () => {
    const seenSlugs: string[] = [];
    const suffixes = ["a1b2", "c3d4"];
    const createFn = vi.fn(async (_auth: AuthContext, input: { slug: string; title: string }) => {
      seenSlugs.push(input.slug);
      if (seenSlugs.length <= 2) {
        return { ok: false as const, status: 409, error: `Slug "${input.slug}" sudah digunakan.` };
      }
      return { ok: true as const, data: makeSummary(input.slug, input.title) };
    });

    const res = await createWorkspaceInvitationWithAutoSlug(
      FAKE_AUTH,
      {
        workspaceId: "22222222-2222-4222-8222-222222222222",
        starterKey: "editorial-gold",
        brideName: "Nadia",
        groomName: "Dimas",
        weddingDate: "2027-08-14",
      },
      {
        suffixGenerator: () => suffixes.shift() ?? "ffff",
        createFn,
      }
    );

    expect(res.ok).toBe(true);
    expect(seenSlugs).toEqual(["nadia-dimas", "nadia-dimas-a1b2", "nadia-dimas-c3d4"]);
    if (res.ok) {
      expect(res.data.slug).toBe("nadia-dimas-c3d4");
      expect(res.data.title).toBe("Nadia & Dimas");
    }

    // Non-collision errors (e.g. 500 storage/DB outage) abort immediately
    const failFn = vi.fn(async () => ({
      ok: false as const,
      status: 500,
      error: "Gagal membuat undangan baru.",
    }));
    const errRes = await createWorkspaceInvitationWithAutoSlug(
      FAKE_AUTH,
      {
        workspaceId: "22222222-2222-4222-8222-222222222222",
        starterKey: "editorial-gold",
        brideName: "Nadia",
        groomName: "Dimas",
      },
      { createFn: failFn }
    );
    expect(errRes.ok).toBe(false);
    expect(failFn).toHaveBeenCalledTimes(1);

    // Exhausted collisions return friendly non-technical message
    const always409 = vi.fn(async () => ({
      ok: false as const,
      status: 409,
      error: "Slug sudah digunakan.",
    }));
    const exhausted = await createWorkspaceInvitationWithAutoSlug(
      FAKE_AUTH,
      {
        workspaceId: "22222222-2222-4222-8222-222222222222",
        starterKey: "editorial-gold",
        brideName: "Nadia",
        groomName: "Dimas",
      },
      { maxAttempts: 3, suffixGenerator: () => "abcd", createFn: always409 }
    );
    expect(exhausted.ok).toBe(false);
    expect(always409).toHaveBeenCalledTimes(3);
    if (!exhausted.ok) {
      expect(exhausted.error.toLowerCase()).not.toContain("slug");
      expect(exhausted.error).not.toContain("23505");
    }
  });
});

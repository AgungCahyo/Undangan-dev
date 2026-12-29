import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { buildStarterInvitationDocument } from "@/src/modules/invitations/starter";
import { applyTemplateToDocument } from "@/src/templates/registry";
import { isEmptyOptionalGuestSection } from "@/src/components/invitation/DocumentRenderer";
import { enablePhotoBoothFeatureAfterPurchase } from "@/src/modules/billing/supabase-billing";
import { nadiaDimasDocument } from "@/src/modules/invitations/seeds/nadia-dimas";

describe("Personal Builder Simplification", () => {
  it("new personal invitation defaults RSVP and Wishes ON and mini game OFF", () => {
    const doc = buildStarterInvitationDocument({
      starterKey: "classic-signature",
      title: "Rina & Bagas",
      brideName: "Rina",
      groomName: "Bagas",
      isPersonal: true,
    });

    expect(doc.sections.find((s) => s.type === "rsvp")?.visible).toBe(true);
    expect(doc.sections.find((s) => s.type === "wishes")?.visible).toBe(true);
    expect(doc.sections.find((s) => s.type === "catch_the_love")?.visible).toBe(false);
  });

  it("switching template preserves mini game OFF, user data, photos, and saved layoutVariant", () => {
    const base = buildStarterInvitationDocument({
      starterKey: "editorial-gold",
      title: "Sari & Bima",
      brideName: "Sari",
      groomName: "Bima",
      isPersonal: true,
    });
    const customized = structuredClone(base);
    customized.cover.image = "/assets/wedding/editorial-gold/cover.webp";
    customized.couple.bride.photo = "/assets/wedding/botanical-sage/bride.webp";
    customized.sections = customized.sections.map((s) => {
      if (s.type === "couple") {
        return { ...s, props: { ...s.props, layoutVariant: "editorial" } };
      }
      if (s.type === "catch_the_love") {
        return { ...s, visible: false };
      }
      return s;
    });

    const switched = applyTemplateToDocument(customized, "minimal-ivory", {
      syncThemePalette: true,
      resetGlobalFonts: true,
    });

    expect(switched.template?.id).toBe("minimal-ivory");
    expect(switched.cover.image).toBe("/assets/wedding/editorial-gold/cover.webp");
    expect(switched.couple.bride.photo).toBe("/assets/wedding/botanical-sage/bride.webp");
    expect(switched.couple.bride.shortName).toBe("Sari");
    expect(switched.couple.groom.shortName).toBe("Bima");
    expect(switched.sections.find((s) => s.type === "catch_the_love")?.visible).toBe(false);
    const couple = switched.sections.find((s) => s.type === "couple");
    expect(couple?.type === "couple" ? couple.props.layoutVariant : null).toBe("editorial");
  });

  it("new reseller invitation preserves template default mini game visibility unchanged", () => {
    const base = buildStarterInvitationDocument({
      starterKey: "classic-signature",
      title: "Base Template",
    });
    if (!base.sections.some((s) => s.type === "catch_the_love")) {
      base.sections.push({
        id: "catch-test",
        type: "catch_the_love",
        visible: true,
        props: {},
      });
    } else {
      base.sections = base.sections.map((s) =>
        s.type === "catch_the_love" ? { ...s, visible: true } : s
      );
    }

    const resellerDoc = buildStarterInvitationDocument({
      starterKey: "classic-signature",
      title: "Klien Reseller",
      baseDocument: base,
      isPersonal: false,
    });
    const defaultDoc = buildStarterInvitationDocument({
      starterKey: "classic-signature",
      title: "Klien Default",
      baseDocument: base,
    });

    expect(resellerDoc.sections.find((s) => s.type === "catch_the_love")?.visible).toBe(true);
    expect(defaultDoc.sections.find((s) => s.type === "catch_the_love")?.visible).toBe(true);
  });

  it("hides empty optional guest sections (story, gallery, digital_gift) without affecting filled ones", () => {
    const emptyStory = structuredClone(nadiaDimasDocument.sections.find((s) => s.type === "story")!);
    if (emptyStory.type === "story") emptyStory.props.items = [];
    expect(isEmptyOptionalGuestSection(emptyStory)).toBe(true);

    const blankStory = structuredClone(emptyStory);
    if (blankStory.type === "story") {
      blankStory.props.items = [
        { id: "s1", date: "  ", title: "", description: "   " },
      ];
    }
    expect(isEmptyOptionalGuestSection(blankStory)).toBe(true);

    const filledStory = structuredClone(emptyStory);
    if (filledStory.type === "story") {
      filledStory.props.items = [
        { id: "s1", date: "2022", title: "Pertemuan Pertama", description: "" },
      ];
    }
    expect(isEmptyOptionalGuestSection(filledStory)).toBe(false);

    const emptyGallery = structuredClone(nadiaDimasDocument.sections.find((s) => s.type === "gallery")!);
    if (emptyGallery.type === "gallery") {
      emptyGallery.props.items = [{ id: "g1", src: "   ", alt: "Foto kosong", aspect: "square" }];
    }
    expect(isEmptyOptionalGuestSection(emptyGallery)).toBe(true);

    const filledGallery = structuredClone(emptyGallery);
    if (filledGallery.type === "gallery") {
      filledGallery.props.items = [
        { id: "g1", src: "/assets/wedding/minimal-ivory/cover.webp", alt: "Sampul", aspect: "tall" },
      ];
    }
    expect(isEmptyOptionalGuestSection(filledGallery)).toBe(false);

    const emptyGift = {
      id: "gift-test",
      type: "digital_gift" as const,
      visible: true,
      props: {
        sectionLabel: "Tanda Kasih",
        note: "",
        revealedSubtitle: "",
        methods: [
          { id: "m1", owner: "bride" as const, label: " ", accountNumber: "", accountHolder: "  ", type: "bank" as const },
        ],
      },
    };
    expect(isEmptyOptionalGuestSection(emptyGift)).toBe(true);

    const filledGift = {
      ...emptyGift,
      props: {
        ...emptyGift.props,
        methods: [
          { id: "m1", owner: "bride" as const, label: "BCA", accountNumber: "1234567890", accountHolder: "Rina", type: "bank" as const },
        ],
      },
    };
    expect(isEmptyOptionalGuestSection(filledGift)).toBe(false);
  });

  it("auto-enables features.photoBooth on draft and published revisions after PhotoBooth purchase", async () => {
    const revisions: Record<string, { id: string; document: Record<string, unknown> }> = {
      "rev-draft": { id: "rev-draft", document: { features: { backgroundMusic: true, photoBooth: false } } },
      "rev-pub": { id: "rev-pub", document: { features: { backgroundMusic: true } } },
    };
    const updates: Array<{ id: string; payload: { document: { features: Record<string, unknown> } } }> = [];

    const fakeDb = {
      from(table: string) {
        if (table === "invitations") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { draft_revision_id: "rev-draft", published_revision_id: "rev-pub" },
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "invitation_revisions") {
          return {
            select: () => ({
              eq: (_col: string, id: string) => ({
                maybeSingle: async () => ({ data: revisions[id] ?? null, error: null }),
              }),
            }),
            update: (payload: { document: { features: Record<string, unknown> } }) => ({
              eq: async (_col: string, id: string) => {
                updates.push({ id, payload });
                revisions[id] = { id, document: payload.document };
                return { error: null };
              },
            }),
          };
        }
        throw new Error(`Unexpected table ${table}`);
      },
    };

    await enablePhotoBoothFeatureAfterPurchase(
      fakeDb as unknown as Parameters<typeof enablePhotoBoothFeatureAfterPurchase>[0],
      "inv-123"
    );

    expect(updates).toHaveLength(2);
    expect(updates.find((u) => u.id === "rev-draft")?.payload.document.features.photoBooth).toBe(true);
    expect(updates.find((u) => u.id === "rev-pub")?.payload.document.features.photoBooth).toBe(true);
    expect(updates.find((u) => u.id === "rev-draft")?.payload.document.features.backgroundMusic).toBe(true);
  });

  it("keeps reseller builder flow intact with 6 steps, personalization, photos card, and gallery layout picker", () => {
    const builderSrc = readFileSync(
      resolve("src/components/dashboard/builder/InvitationBuilder.tsx"),
      "utf8"
    );
    const workspaceSrc = readFileSync(
      resolve("src/components/dashboard/InvitationWorkspaceClient.tsx"),
      "utf8"
    );
    const guidedSrc = readFileSync(
      resolve("src/components/dashboard/builder/GuidedWeddingStudio.tsx"),
      "utf8"
    );
    const photosSrc = readFileSync(
      resolve("src/components/dashboard/builder/BuilderPhotosStep.tsx"),
      "utf8"
    );

    expect(builderSrc).toContain("RESELLER_BUILDER_STEPS");
    expect(builderSrc).toContain('id: "personalization", stepNum: 4, label: "Atur Tampilan"');
    expect(builderSrc).toContain('isResellerWorkspace && effectiveStep === "personalization"');
    expect(builderSrc).toContain("hidePhotosCard={!isResellerWorkspace}");
    expect(builderSrc).toContain("hideLayoutPicker={!isResellerWorkspace}");
    expect(builderSrc).toContain('isResellerWorkspace ? "grid-cols-6" : "grid-cols-5"');
    expect(builderSrc).toContain("PERSONAL_BUILDER_STEPS");
    expect(builderSrc).toContain("Ubah lagu &amp; fitur");
    expect(builderSrc).toContain("PersonalQuickFeaturesModal");

    expect(guidedSrc).toContain("hidePhotosCard = false");
    expect(photosSrc).toContain("!hideLayoutPicker && galleryLayouts.length > 1");
    expect(workspaceSrc).toContain('initialTab === "edit"');
    expect(workspaceSrc).toContain('if (!isResellerWorkspace && rawStep === "personalization")');
  });
});

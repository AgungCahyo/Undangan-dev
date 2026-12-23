import type { EntitlementsMap } from "./packages-catalog";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";
import { getTemplateCatalogItem } from "@/src/modules/invitations/templates-catalog";

export type PremiumFeatureKey = "syncedLyrics" | "miniGame" | "premiumTemplate";

export interface PremiumFeatureConflict {
  featureKey: PremiumFeatureKey;
  code:
    | "PREMIUM_LYRICS_REQUIRED"
    | "PREMIUM_MINIGAME_REQUIRED"
    | "PREMIUM_TEMPLATE_REQUIRED";
  label: string;
  reason: string;
}

export interface PremiumPublishEvaluation {
  allowed: boolean;
  conflicts: PremiumFeatureConflict[];
  message: string;
}

/** True when background music playback is active in the invitation document. */
export function isBackgroundMusicActive(doc: InvitationDocumentV1): boolean {
  return doc.features.backgroundMusic !== false && Boolean(doc.audio?.src?.trim());
}

/** True when synchronized lyrics rail is active alongside music configuration. */
export function isLyricsRailActive(doc: InvitationDocumentV1): boolean {
  return (
    doc.features.backgroundMusic !== false &&
    doc.features.lyricsRail === true &&
    Boolean(doc.audio?.src?.trim()) &&
    Boolean(doc.audio?.lyricsSrc?.trim() || doc.audio?.lyricsText?.trim())
  );
}

/** True when the Catch the Love mini game section is visible in the invitation document. */
export function isMiniGameActive(doc: InvitationDocumentV1): boolean {
  return doc.sections.some((section) => section.type === "catch_the_love" && section.visible);
}

/**
 * Evaluates whether the document tries to publish active Premium features
 * (`premiumTemplate`, `syncedLyrics`, or `miniGame`) without corresponding entitlements.
 * Background music itself is free for every plan and never blocks publishing.
 */
export function evaluatePremiumPublishConflicts(
  doc: InvitationDocumentV1,
  entitlements: EntitlementsMap
): PremiumPublishEvaluation {
  const conflicts: PremiumFeatureConflict[] = [];

  const templateItem = doc.template?.id ? getTemplateCatalogItem(doc.template.id) : null;
  if (templateItem?.tier === "premium" && !entitlements.premiumTemplates) {
    conflicts.push({
      featureKey: "premiumTemplate",
      code: "PREMIUM_TEMPLATE_REQUIRED",
      label: `Template ${templateItem.label}`,
      reason: `Template ${templateItem.label} termasuk dalam paket publikasi Premium. Pilih paket Premium saat menerbitkan undangan ini, atau pilih template Basic (data undangan Anda tetap tersimpan).`,
    });
  }

  if (!entitlements.syncedLyrics && isLyricsRailActive(doc)) {
    conflicts.push({
      featureKey: "syncedLyrics",
      code: "PREMIUM_LYRICS_REQUIRED",
      label: "Lirik Musik Tersinkron",
      reason:
        "Tampilan lirik tersinkron termasuk dalam paket publikasi Premium. Anda tetap dapat memutar dan menerbitkan musik latar pada paket Basic dengan menonaktifkan lirik sementara.",
    });
  }

  if (!entitlements.miniGame && isMiniGameActive(doc)) {
    conflicts.push({
      featureKey: "miniGame",
      code: "PREMIUM_MINIGAME_REQUIRED",
      label: "Mini Game Catch the Love",
      reason:
        "Mini Game Catch the Love termasuk dalam paket publikasi Premium. Pilih paket Premium saat menerbitkan undangan ini, atau sembunyikan bagian ini sementara (konfigurasi tetap tersimpan).",
    });
  }

  if (conflicts.length === 0) {
    return { allowed: true, conflicts: [], message: "" };
  }

  const names = conflicts.map((c) => c.label).join(" dan ");
  const hasTemplateConflict = conflicts.some((c) => c.featureKey === "premiumTemplate");
  return {
    allowed: false,
    conflicts,
    message: hasTemplateConflict
      ? `Undangan ini menggunakan item paket Premium (${names}). Pilih paket Premium saat menerbitkan undangan ini, atau beralih ke template Basic / nonaktifkan fitur tambahan sementara.`
      : `Undangan ini mengaktifkan fitur paket Premium (${names}). Musik latar tetap termasuk di paket Basic; pilih paket Premium saat menerbitkan atau nonaktifkan sementara fitur tersebut.`,
  };
}

/**
 * Non-destructive helper for editor UX: turns off active Premium flags
 * (`lyricsRail` and `catch_the_love` visibility) while keeping background music
 * active and preserving all audio, lyrics, and mini-game configuration intact.
 */
export function disablePremiumFeaturesNonDestructively(
  doc: InvitationDocumentV1
): InvitationDocumentV1 {
  const next = structuredClone(doc);
  next.features = {
    ...next.features,
    lyricsRail: false,
  };
  next.sections = next.sections.map((section) =>
    section.type === "catch_the_love" ? { ...section, visible: false } : section
  );
  return next;
}

/**
 * Runtime view sanitizer for public `/i/[slug]` rendering.
 * Enforces plan expiration / downgrade cleanly without mutating stored documents
 * and without ever disabling or stripping background music playback.
 */
export function applyEntitlementsForPublicRender(
  doc: InvitationDocumentV1,
  entitlements: EntitlementsMap
): InvitationDocumentV1 {
  const needsLyricsStrip = !entitlements.syncedLyrics && doc.features.lyricsRail === true;
  const needsGameStrip = !entitlements.miniGame && isMiniGameActive(doc);
  const needsPhotoBoothStrip = !entitlements.photoBooth && doc.features.photoBooth === true;
  const makerName = doc.maker?.name?.trim().toLowerCase() ?? "";
  const isDefaultKalaNikahMaker =
    !doc.maker || makerName === "" || makerName === "kalanikah" || makerName === "undanganku";
  const needsBrandingStrip =
    entitlements.removeBranding === true && Boolean(doc.maker) && isDefaultKalaNikahMaker;
  const needsBrandingAdd = !entitlements.removeBranding && !doc.maker;

  if (
    !needsLyricsStrip &&
    !needsGameStrip &&
    !needsPhotoBoothStrip &&
    !needsBrandingStrip &&
    !needsBrandingAdd
  ) {
    return doc;
  }

  const runtimeView = structuredClone(doc);

  if (needsLyricsStrip || needsPhotoBoothStrip) {
    runtimeView.features = {
      ...runtimeView.features,
      ...(needsLyricsStrip ? { lyricsRail: false } : {}),
      ...(needsPhotoBoothStrip ? { photoBooth: false } : {}),
    };
  }

  if (needsGameStrip) {
    runtimeView.sections = runtimeView.sections.map((section) =>
      section.type === "catch_the_love" ? { ...section, visible: false } : section
    );
  }

  if (needsBrandingStrip) {
    delete runtimeView.maker;
  } else if (needsBrandingAdd) {
    runtimeView.maker = { name: "KalaNikah" };
  }

  return runtimeView;
}

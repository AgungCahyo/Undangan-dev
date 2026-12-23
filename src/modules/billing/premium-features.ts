import type { EntitlementsMap } from "./packages-catalog";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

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
 * Legacy compatibility helper retained for callers & historical exports.
 * All standard templates (including Editorial Gold), background music,
 * synchronized lyrics, and Catch the Love are standard features and NEVER
 * block publishing under Personal or Reseller models.
 *
 * PhotoBooth and PhotoWall remain separate add-ons checked via their own
 * entitlements (`entitlements.photoBooth`, `entitlements.photoWall`).
 */
export function evaluatePremiumPublishConflicts(
  _doc: InvitationDocumentV1,
  _entitlements: EntitlementsMap
): PremiumPublishEvaluation {
  void _doc;
  void _entitlements;
  return { allowed: true, conflicts: [], message: "" };
}

/**
 * @deprecated Legacy helper retained strictly as a non-destructive no-op.
 * Standard features (synced lyrics & Catch the Love) must never be disabled
 * in order to publish an invitation.
 */
export function disablePremiumFeaturesNonDestructively(
  doc: InvitationDocumentV1
): InvitationDocumentV1 {
  return structuredClone(doc);
}

/**
 * Runtime view sanitizer for public `/i/[slug]` rendering.
 * Enforces separate add-on entitlements (PhotoBooth) and branding removal
 * cleanly without mutating stored documents and without ever stripping
 * standard features (background music, synced lyrics, Catch the Love).
 */
export function applyEntitlementsForPublicRender(
  doc: InvitationDocumentV1,
  entitlements: EntitlementsMap
): InvitationDocumentV1 {
  const needsPhotoBoothStrip = !entitlements.photoBooth && doc.features.photoBooth === true;
  const makerName = doc.maker?.name?.trim().toLowerCase() ?? "";
  const isDefaultKalaNikahMaker =
    !doc.maker || makerName === "" || makerName === "kalanikah" || makerName === "undanganku";
  const needsBrandingStrip =
    entitlements.removeBranding === true && Boolean(doc.maker) && isDefaultKalaNikahMaker;
  const needsBrandingAdd = !entitlements.removeBranding && !doc.maker;

  if (!needsPhotoBoothStrip && !needsBrandingStrip && !needsBrandingAdd) {
    return doc;
  }

  const runtimeView = structuredClone(doc);

  if (needsPhotoBoothStrip) {
    runtimeView.features = {
      ...runtimeView.features,
      photoBooth: false,
    };
  }

  if (needsBrandingStrip) {
    delete runtimeView.maker;
  } else if (needsBrandingAdd) {
    runtimeView.maker = { name: "KalaNikah" };
  }

  return runtimeView;
}

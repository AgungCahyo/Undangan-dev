import type { EntitlementsMap } from "./packages-catalog";
import type { InvitationDocumentV1 } from "@/src/modules/invitations/schema";

export type PremiumFeatureKey = "musicLyrics" | "miniGame";

export interface PremiumFeatureConflict {
  featureKey: PremiumFeatureKey;
  code: "PREMIUM_MUSIC_REQUIRED" | "PREMIUM_MINIGAME_REQUIRED";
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
    Boolean(doc.audio?.lyricsSrc?.trim() || doc.audio?.lyricsText?.trim())
  );
}

/** True when the Catch the Love mini game section is visible in the invitation document. */
export function isMiniGameActive(doc: InvitationDocumentV1): boolean {
  return doc.sections.some((section) => section.type === "catch_the_love" && section.visible);
}

/**
 * Evaluates whether the document tries to publish active Premium features
 * without corresponding workspace entitlements.
 * Note: Draft preview remains allowed for all users.
 */
export function evaluatePremiumPublishConflicts(
  doc: InvitationDocumentV1,
  entitlements: EntitlementsMap
): PremiumPublishEvaluation {
  const conflicts: PremiumFeatureConflict[] = [];

  if (!entitlements.musicLyrics && (isBackgroundMusicActive(doc) || isLyricsRailActive(doc))) {
    conflicts.push({
      featureKey: "musicLyrics",
      code: "PREMIUM_MUSIC_REQUIRED",
      label: "Musik Latar & Lirik Tersinkron",
      reason:
        "Musik latar dan lirik tersinkron termasuk fitur Premium. Tingkatkan ke paket Premium atau nonaktifkan sementara sebelum menerbitkan (pengaturan lagu Anda tetap tersimpan).",
    });
  }

  if (!entitlements.miniGame && isMiniGameActive(doc)) {
    conflicts.push({
      featureKey: "miniGame",
      code: "PREMIUM_MINIGAME_REQUIRED",
      label: "Mini Game Catch the Love",
      reason:
        "Mini Game Catch the Love termasuk fitur Premium. Tingkatkan ke paket Premium atau sembunyikan bagian ini sementara sebelum menerbitkan (konfigurasi tetap tersimpan).",
    });
  }

  if (conflicts.length === 0) {
    return { allowed: true, conflicts: [], message: "" };
  }

  const names = conflicts.map((c) => c.label).join(" dan ");
  return {
    allowed: false,
    conflicts,
    message: `Undangan Anda masih mengaktifkan fitur Premium (${names}). Tingkatkan ke paket Premium untuk menerbitkannya, atau nonaktifkan sementara agar tetap bisa terbit tanpa menghapus pengaturan yang sudah dibuat.`,
  };
}

/**
 * Non-destructive helper for editor UX: turns off active Premium flags while
 * keeping every audio track, volume, start offset, player style, lyrics, and
 * mini-game section configuration intact in the draft document.
 */
export function disablePremiumFeaturesNonDestructively(
  doc: InvitationDocumentV1
): InvitationDocumentV1 {
  const next = structuredClone(doc);
  next.features = {
    ...next.features,
    backgroundMusic: false,
    lyricsRail: false,
  };
  next.sections = next.sections.map((section) =>
    section.type === "catch_the_love" ? { ...section, visible: false } : section
  );
  return next;
}

/**
 * Runtime view sanitizer for public `/i/[slug]` rendering.
 * Enforces plan expiration / downgrade cleanly without mutating or deleting
 * persisted `draft_document` or `published_document` JSON in the database.
 */
export function applyEntitlementsForPublicRender(
  doc: InvitationDocumentV1,
  entitlements: EntitlementsMap
): InvitationDocumentV1 {
  const needsMusicStrip =
    !entitlements.musicLyrics &&
    (doc.features.backgroundMusic !== false || doc.features.lyricsRail || Boolean(doc.audio));
  const needsGameStrip = !entitlements.miniGame && isMiniGameActive(doc);

  if (!needsMusicStrip && !needsGameStrip) {
    return doc;
  }

  const runtimeView = structuredClone(doc);

  if (!entitlements.musicLyrics) {
    runtimeView.features = {
      ...runtimeView.features,
      backgroundMusic: false,
      lyricsRail: false,
    };
    runtimeView.audio = undefined;
  }

  if (!entitlements.miniGame) {
    runtimeView.sections = runtimeView.sections.map((section) =>
      section.type === "catch_the_love" ? { ...section, visible: false } : section
    );
  }

  return runtimeView;
}

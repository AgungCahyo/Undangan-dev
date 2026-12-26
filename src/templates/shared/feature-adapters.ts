import type { InvitationRenderMode } from "@/src/context/InvitationRuntimeContext";
import type { RSVPFormData } from "@/src/types/rsvp";
import { saveRSVPResponse } from "@/src/lib/rsvp-service";
import { fetchWishes, saveWish } from "@/src/lib/wishes-service";
import {
  fetchLeaderboard,
  submitScore,
  type LeaderboardEntry,
} from "@/src/lib/game-score-service";

export interface WishRecordLike {
  id: number;
  name: string;
  message: string;
  date: string;
  isPinned: boolean;
}

export type FeatureMutationResult<T = void> =
  | { ok: true; simulated: boolean; data?: T }
  | {
      ok: false;
      simulated: boolean;
      reason:
        | "editor_readonly"
        | "preview_simulation"
        | "not_configured"
        | "error";
      message: string;
    };

export type WishesLoadResult =
  | { status: "ok"; data: WishRecordLike[]; simulated: boolean }
  | { status: "not_found"; data: []; simulated: boolean }
  | { status: "unavailable"; data: []; simulated: boolean }
  | { status: "skipped"; data: []; simulated: boolean }
  | { status: "error"; data: []; simulated: boolean; message: string };

export type LeaderboardLoadResult =
  | { status: "ok"; data: LeaderboardEntry[]; simulated: boolean }
  | { status: "skipped"; data: []; simulated: boolean }
  | { status: "error"; data: []; simulated: boolean; message: string };

export interface InvitationFeatureAdapter {
  readonly mode: InvitationRenderMode;
  readonly isPreview: boolean;
  readonly isEditor: boolean;
  submitRsvp(input: {
    formData: RSVPFormData;
    guestSlug?: string;
    invitationSlug: string;
  }): Promise<FeatureMutationResult>;
  loadWishes(invitationSlug?: string): Promise<WishesLoadResult>;
  submitWish(input: {
    name: string;
    message: string;
    invitationSlug?: string;
  }): Promise<FeatureMutationResult>;
  loadLeaderboard(invitationSlug?: string): Promise<LeaderboardLoadResult>;
  submitGameScore(input: {
    playerName: string;
    score: number;
    invitationSlug?: string;
  }): Promise<FeatureMutationResult<LeaderboardEntry[]>>;
}

export interface PublishedFeatureHandlers {
  saveRSVPResponse?: typeof saveRSVPResponse;
  fetchWishes?: typeof fetchWishes;
  saveWish?: typeof saveWish;
  fetchLeaderboard?: typeof fetchLeaderboard;
  submitScore?: typeof submitScore;
}

export function createEditorReadOnlyAdapter(): InvitationFeatureAdapter {
  return {
    mode: "editor",
    isPreview: false,
    isEditor: true,
    async submitRsvp() {
      return {
        ok: false,
        simulated: false,
        reason: "editor_readonly",
        message: "Mode editor — formulir RSVP hanya untuk pratinjau tata letak.",
      };
    },
    async loadWishes() {
      return { status: "skipped", data: [], simulated: false };
    },
    async submitWish() {
      return {
        ok: false,
        simulated: false,
        reason: "editor_readonly",
        message: "Mode editor — formulir ucapan hanya untuk pratinjau tata letak.",
      };
    },
    async loadLeaderboard() {
      return { status: "skipped", data: [], simulated: false };
    },
    async submitGameScore() {
      return {
        ok: false,
        simulated: false,
        reason: "editor_readonly",
        message: "Mode editor — skor permainan tidak disimpan.",
      };
    },
  };
}

export function createPreviewSimulationAdapter(): InvitationFeatureAdapter {
  return {
    mode: "preview",
    isPreview: true,
    isEditor: false,
    async submitRsvp() {
      return {
        ok: false,
        simulated: true,
        reason: "preview_simulation",
        message: "Mode pratinjau — konfirmasi tidak disimpan.",
      };
    },
    async loadWishes() {
      return { status: "skipped", data: [], simulated: true };
    },
    async submitWish() {
      return {
        ok: false,
        simulated: true,
        reason: "preview_simulation",
        message: "Mode pratinjau — ucapan tidak disimpan.",
      };
    },
    async loadLeaderboard() {
      return { status: "skipped", data: [], simulated: true };
    },
    async submitGameScore() {
      return {
        ok: false,
        simulated: true,
        reason: "preview_simulation",
        message: "Mode pratinjau — skor tidak disimpan.",
      };
    },
  };
}

export function createPublishedFeatureAdapter(
  handlers: PublishedFeatureHandlers = {}
): InvitationFeatureAdapter {
  const execSaveRsvp = handlers.saveRSVPResponse ?? saveRSVPResponse;
  const execFetchWishes = handlers.fetchWishes ?? fetchWishes;
  const execSaveWish = handlers.saveWish ?? saveWish;
  const execFetchLeaderboard = handlers.fetchLeaderboard ?? fetchLeaderboard;
  const execSubmitScore = handlers.submitScore ?? submitScore;

  return {
    mode: "published",
    isPreview: false,
    isEditor: false,
    async submitRsvp({ formData, guestSlug, invitationSlug }) {
      await execSaveRsvp(formData, guestSlug, invitationSlug);
      return { ok: true, simulated: false };
    },
    async loadWishes(invitationSlug) {
      const result = await execFetchWishes(invitationSlug);
      if ("notConfigured" in result && result.notConfigured) {
        return { status: "unavailable", data: [], simulated: false };
      }
      if ("notFound" in result && result.notFound) {
        return { status: "not_found", data: [], simulated: false };
      }
      if (result.success) {
        return { status: "ok", data: result.data, simulated: false };
      }
      return {
        status: "error",
        data: [],
        simulated: false,
        message: "Gagal memuat ucapan.",
      };
    },
    async submitWish({ name, message, invitationSlug }) {
      const result = await execSaveWish(name, message, invitationSlug);
      if (result.success) {
        return { ok: true, simulated: false };
      }
      return {
        ok: false,
        simulated: false,
        reason: "error",
        message: "Gagal menyimpan ucapan. Silakan coba lagi.",
      };
    },
    async loadLeaderboard(invitationSlug) {
      try {
        const rows = await execFetchLeaderboard(invitationSlug);
        return { status: "ok", data: rows, simulated: false };
      } catch {
        return {
          status: "error",
          data: [],
          simulated: false,
          message: "Gagal memuat papan skor.",
        };
      }
    },
    async submitGameScore({ playerName, score, invitationSlug }) {
      const res = await execSubmitScore(playerName, score, invitationSlug);
      return { ok: true, simulated: false, data: res.scores };
    },
  };
}

export function resolveFeatureAdapter(input: {
  renderMode: InvitationRenderMode;
  isPreview?: boolean;
  publishedHandlers?: PublishedFeatureHandlers;
}): InvitationFeatureAdapter {
  if (input.renderMode === "editor") {
    return createEditorReadOnlyAdapter();
  }
  if (input.isPreview || input.renderMode === "preview") {
    return createPreviewSimulationAdapter();
  }
  return createPublishedFeatureAdapter(input.publishedHandlers);
}

import { beforeEach, describe, expect, it, vi } from "vitest";
import { detectAudioMimeFromBytes, detectImageMimeFromBytes } from "@/src/lib/validation/media";
import { CURATED_MUSIC_LIBRARY } from "@/src/modules/invitations/music-library";

vi.mock("server-only", () => ({}));

const state = vi.hoisted(() => ({
  tracks: [] as Array<Record<string, unknown>>,
  invitations: [] as Array<Record<string, unknown>>,
  uploadedPaths: [] as string[],
  removedPaths: [] as string[],
}));

vi.mock("@/src/server/db", () => ({
  serviceClient: () => {
    const createBuilder = (table: string) => {
      const filters: Array<{ col: string; val: unknown }> = [];
      let updatePatch: Record<string, unknown> | null = null;
      let isDelete = false;

      const matches = (row: Record<string, unknown>) =>
        filters.every((f) => row[f.col] === f.val);

      const builder: Record<string, unknown> = {
        select: () => builder,
        eq: (col: string, val: unknown) => {
          filters.push({ col, val });
          return builder;
        },
        order: () => builder,
        limit: () => builder,
        insert: (payload: Record<string, unknown> | Array<Record<string, unknown>>) => {
          const rows = Array.isArray(payload) ? payload : [payload];
          const inserted = rows.map((r) => ({
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            ...r,
          }));
          if (table === "music_tracks") {
            state.tracks.push(...inserted);
          }
          return {
            select: () => ({
              single: async () => ({ data: inserted[0], error: null }),
            }),
            then: (resolve: (v: { error: null }) => void) => resolve({ error: null }),
          };
        },
        update: (patch: Record<string, unknown>) => {
          updatePatch = patch;
          return builder;
        },
        delete: () => {
          isDelete = true;
          return builder;
        },
        maybeSingle: async () => {
          const pool = table === "music_tracks" ? state.tracks : state.invitations;
          const found = pool.find(matches) ?? null;
          return { data: found, error: null };
        },
        single: async () => {
          if (table === "music_tracks" && updatePatch) {
            const idx = state.tracks.findIndex(matches);
            if (idx >= 0) {
              state.tracks[idx] = { ...state.tracks[idx]!, ...updatePatch };
              return { data: state.tracks[idx], error: null };
            }
          }
          return { data: null, error: { message: "not found" } };
        },
        then: (resolve: (v: { data: unknown; error: null }) => void) => {
          if (table === "music_tracks" && isDelete) {
            state.tracks = state.tracks.filter((r) => !matches(r));
            resolve({ data: null, error: null });
            return;
          }
          const pool = table === "music_tracks" ? state.tracks : state.invitations;
          resolve({ data: pool.filter(matches), error: null });
        },
      };
      return builder;
    };

    return {
      from: (table: string) => createBuilder(table),
      storage: {
        from: () => ({
          upload: async (path: string) => {
            state.uploadedPaths.push(path);
            return { error: null };
          },
          remove: async (paths: string[]) => {
            state.removedPaths.push(...paths);
            return { error: null };
          },
        }),
      },
    };
  },
}));

import {
  createAdminMusicTrack,
  deleteAdminMusicTrack,
  getPublishedTrackLyricsLrc,
  listPublishedMusicLibraryTracks,
  updateAdminMusicTrack,
} from "./supabase-music";

describe("Music Library repository & media validation", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    state.tracks = [];
    state.invitations = [];
    state.uploadedPaths = [];
    state.removedPaths = [];
  });

  it("rejects spoofed text/html disguised as MP3 and fake PNG cover images", async () => {
    const validMp3 = new Uint8Array([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, 0, 0, 0, 0]);
    const spoofedMp3 = Buffer.from("<html><body>not audio</body></html>");
    const spoofedCover = Buffer.from("GIF89a......");

    expect(detectAudioMimeFromBytes(spoofedMp3)).toBeNull();
    expect(detectImageMimeFromBytes(spoofedCover)).toBeNull();

    const badAudio = await createAdminMusicTrack({
      actorId: "admin-1",
      title: "Fake Audio",
      artist: "Tester",
      audioBuffer: spoofedMp3,
    });
    expect(badAudio.ok).toBe(false);
    if (!badAudio.ok) expect(badAudio.status).toBe(400);

    const badCover = await createAdminMusicTrack({
      actorId: "admin-1",
      title: "Bad Cover",
      artist: "Tester",
      audioBuffer: Buffer.from(validMp3),
      coverBuffer: spoofedCover,
    });
    expect(badCover.ok).toBe(false);
    if (!badCover.ok) expect(badCover.status).toBe(400);
  });

  it("preserves existing lyrics when replacing audio file and blocks delete if invitations depend on track", async () => {
    const validMp3 = Buffer.from([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, 0, 0, 0, 0]);
    const validWav = Buffer.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]);

    const created = await createAdminMusicTrack({
      actorId: "admin-1",
      title: "Melodi Akad",
      artist: "KalaNikah Ensemble",
      durationSeconds: 180,
      status: "draft",
      audioBuffer: validMp3,
      initialLyricsRaw: "[00:05.00]Baris pertama\n[00:10.00]Baris kedua",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // Draft track and draft lyrics are NOT exposed publicly yet
    const pubBefore = await listPublishedMusicLibraryTracks();
    expect(pubBefore.some((t) => t.id === created.data.id)).toBe(false);
    expect(await getPublishedTrackLyricsLrc(created.data.id)).toBeNull();

    // Publish track + lyrics
    const published = await updateAdminMusicTrack(created.data.id, {
      actorId: "admin-1",
      status: "published",
      lyricsStatus: "published",
    });
    expect(published.ok).toBe(true);

    const pubAfter = await listPublishedMusicLibraryTracks();
    expect(pubAfter.some((t) => t.id === created.data.id)).toBe(true);
    const lrcRes = await getPublishedTrackLyricsLrc(created.data.id);
    expect(lrcRes?.lrc).toContain("[00:05.00]Baris pertama");

    // Replace audio file -> lyrics & published status MUST remain intact!
    const replaced = await updateAdminMusicTrack(created.data.id, {
      actorId: "admin-1",
      audioBuffer: validWav,
    });
    expect(replaced.ok).toBe(true);
    if (!replaced.ok) return;
    expect(replaced.data.audioMimeType).toBe("audio/wav");
    expect(replaced.data.lyricsStatus).toBe("published");
    expect(replaced.data.lyricsLrc).toContain("[00:10.00]Baris kedua");
    expect(state.removedPaths.length).toBe(1); // Old audio cleaned up

    // Dependency check: invitation referencing this track blocks delete (409)
    state.invitations.push({
      id: "inv-1",
      draft_document: { audio: { libraryTrackId: created.data.id, src: replaced.data.audioUrl } },
    });
    const blockedDel = await deleteAdminMusicTrack("admin-1", created.data.id);
    expect(blockedDel.ok).toBe(false);
    if (!blockedDel.ok) expect(blockedDel.status).toBe(409);

    // Unused track deletes cleanly and removes storage object
    state.invitations = [];
    const allowedDel = await deleteAdminMusicTrack("admin-1", created.data.id);
    expect(allowedDel.ok).toBe(true);
  });

  it("falls back safely to CURATED_MUSIC_LIBRARY when DB has zero rows", async () => {
    const tracks = await listPublishedMusicLibraryTracks();
    expect(tracks.length).toBe(CURATED_MUSIC_LIBRARY.length);
  });
});

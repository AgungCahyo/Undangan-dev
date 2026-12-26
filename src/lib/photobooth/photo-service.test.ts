import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/src/lib/supabase", () => ({
  supabase: {
    storage: {
      from: () => ({
        getPublicUrl: (path: string, opts?: { download?: string }) => ({
          data: {
            publicUrl: opts?.download
              ? `https://cdn.example.com/${path}?download=${encodeURIComponent(opts.download)}`
              : `https://cdn.example.com/${path}`,
          },
        }),
      }),
    },
  },
  isSupabaseConfigured: true,
}));

import {
  PhotoWallFetchError,
  fetchApprovedPhotos,
  photoUrl,
} from "./photo-service";

describe("photo-service Photo Wall helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns empty string from photoUrl when path is empty or whitespace", () => {
    expect(photoUrl("")).toBe("");
    expect(photoUrl("   ")).toBe("");
    expect(photoUrl("invitations/1/photos/a.jpg")).toBe(
      "https://cdn.example.com/invitations/1/photos/a.jpg"
    );
  });

  it("throws PhotoWallFetchError with notConfigured when API returns 503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ notConfigured: true }), {
          status: 503,
          headers: { "content-type": "application/json" },
        })
      )
    );

    await expect(fetchApprovedPhotos(120, "rina-bagas")).rejects.toMatchObject({
      name: "PhotoWallFetchError",
      status: 503,
      notConfigured: true,
    });
  });

  it("propagates server error message via PhotoWallFetchError on non-OK response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Photo Wall tidak tersedia." }), {
          status: 500,
          headers: { "content-type": "application/json" },
        })
      )
    );

    await expect(fetchApprovedPhotos(120, "rina-bagas")).rejects.toThrow(
      "Photo Wall tidak tersedia."
    );
  });

  it("wraps network errors in PhotoWallFetchError", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    try {
      await fetchApprovedPhotos(120);
      expect.unreachable("Should throw PhotoWallFetchError");
    } catch (err) {
      expect(err).toBeInstanceOf(PhotoWallFetchError);
      expect((err as PhotoWallFetchError).status).toBe(0);
      expect((err as PhotoWallFetchError).notConfigured).toBe(false);
    }
  });

  it("returns approved photos scoped to the invitation slug", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          photos: [
            {
              id: "p1",
              guest_name: "Budi",
              storage_path: "invitations/1/photos/p1.jpg",
              status: "approved",
              created_at: "2026-12-01T10:00:00Z",
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const rows = await fetchApprovedPhotos(10, "rina & bagas");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/photobooth/photos?invitation=rina%20%26%20bagas",
      { cache: "no-store" }
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe("p1");
  });
});

import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockRequireWorkspaceRole,
  mockServiceClient,
  mockGetInvitationEntitlements,
  mockGetWorkspaceTenantType,
  mockReadBoolSetting,
  mockResolveInvitationScope,
  mockResolveInvitationByEditToken,
  mockApplyUploadedMediaToDraftViaEditToken,
} = vi.hoisted(() => ({
  mockRequireWorkspaceRole: vi.fn(),
  mockServiceClient: vi.fn(),
  mockGetInvitationEntitlements: vi.fn(),
  mockGetWorkspaceTenantType: vi.fn(),
  mockReadBoolSetting: vi.fn(),
  mockResolveInvitationScope: vi.fn(),
  mockResolveInvitationByEditToken: vi.fn(),
  mockApplyUploadedMediaToDraftViaEditToken: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/src/server/auth", () => ({
  requireWorkspaceRole: mockRequireWorkspaceRole,
}));

vi.mock("@/src/server/db", () => ({
  serviceClient: mockServiceClient,
}));

vi.mock("@/src/modules/billing/supabase-billing", () => ({
  getInvitationEntitlements: mockGetInvitationEntitlements,
}));

vi.mock("@/src/modules/billing/entitlements", () => ({
  isBillingEnforcementEnabled: () => false,
}));

vi.mock("@/src/server/rate-limit", () => ({
  enforceRateLimit: () => null,
}));

vi.mock("@/src/server/app-settings", () => ({
  PHOTO_AUTO_APPROVE_KEY: "photobooth_auto_approve",
  readBoolSetting: mockReadBoolSetting,
}));

vi.mock("@/src/server/invitation-scope", () => ({
  readInvitationSlugParam: () => "",
  resolveInvitationScope: mockResolveInvitationScope,
}));

vi.mock("@/src/server/workspace-tenant", () => ({
  getWorkspaceTenantType: mockGetWorkspaceTenantType,
}));

vi.mock("@/src/modules/reseller/share-token", () => ({
  canUseEditLinkScope: (scopes: string[], target: string) => scopes.includes(target),
}));

vi.mock("@/src/modules/reseller/supabase-reseller", () => ({
  resolveInvitationByEditToken: mockResolveInvitationByEditToken,
  applyUploadedMediaToDraftViaEditToken: mockApplyUploadedMediaToDraftViaEditToken,
}));

import { NextResponse } from "next/server";
import {
  DELETE as mediaDelete,
  POST as mediaPost,
} from "@/app/api/dashboard/invitations/[id]/media/route";
import { POST as shareMediaPost } from "@/app/api/share/edit/[token]/media/route";
import { POST as photoboothSubmitPost } from "@/app/api/photobooth/submit/route";

const INV_PERSONAL_ID = "11111111-1111-4111-8111-111111111111";
const INV_RESELLER_ID = "22222222-2222-4222-8222-222222222222";
const WS_PERSONAL_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const WS_RESELLER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const USER_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const ASSET_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const PHOTO_ID = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

function makeValidJpegFile(name = "couple.jpg", size = 128): File {
  const bytes = new Uint8Array(Math.max(12, size));
  bytes[0] = 0xff;
  bytes[1] = 0xd8;
  bytes[2] = 0xff;
  bytes[3] = 0xe0;
  return new File([bytes], name, { type: "image/jpeg" });
}

function createFakeMediaSupabase(options?: {
  invRow?: { workspace_id: string; is_legacy_root: boolean } | null;
  invErr?: { code?: string; message?: string } | null;
  uploadErr?: { message: string } | null;
  assetErr?: { code?: string; message: string } | null;
  deleteRows?: Array<{ storage_path: string }>;
}) {
  const removedPaths: string[] = [];
  const uploadedPaths: string[] = [];
  const insertedAssets: Array<Record<string, unknown>> = [];

  const supabase = {
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn(async (path: string) => {
          if (options?.uploadErr) return { error: options.uploadErr };
          uploadedPaths.push(path);
          return { data: { path }, error: null };
        }),
        remove: vi.fn(async (paths: string[]) => {
          removedPaths.push(...paths);
          return { data: [], error: null };
        }),
      })),
    },
    from: vi.fn((table: string) => {
      if (table === "invitations") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn(async () => ({
                data: options?.invRow ?? null,
                error: options?.invErr ?? null,
              })),
            })),
          })),
        };
      }
      if (table === "invitation_assets") {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(async () => ({ data: [], error: null })),
          })),
          insert: vi.fn((row: Record<string, unknown>) => ({
            select: vi.fn(() => ({
              single: vi.fn(async () => {
                if (options?.assetErr) {
                  return { data: null, error: options.assetErr };
                }
                const saved = {
                  id: ASSET_ID,
                  ...row,
                  created_at: "2026-12-22T10:00:00.000Z",
                };
                insertedAssets.push(saved);
                return { data: saved, error: null };
              }),
            })),
          })),
          delete: vi.fn(() => ({
            eq: vi.fn(() => ({
              eq: vi.fn(() => ({
                select: vi.fn(async () => ({
                  data: options?.deleteRows ?? [],
                  error: null,
                })),
              })),
            })),
          })),
        };
      }
      throw new Error(`Unexpected table query: ${table}`);
    }),
  };

  return { supabase, removedPaths, uploadedPaths, insertedAssets };
}

describe("photo upload permissions & route regression coverage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    mockGetInvitationEntitlements.mockResolvedValue({
      effective: { maxStorageMb: 50, photoBooth: true, photoWall: true },
    });
  });

  it("1) Personal user uploads photo cleanly into invitation-media and records invitation_assets", async () => {
    const fake = createFakeMediaSupabase({
      invRow: { workspace_id: WS_PERSONAL_ID, is_legacy_root: false },
    });
    mockRequireWorkspaceRole.mockResolvedValue({
      ctx: { user: { id: USER_ID }, supabase: fake.supabase },
      workspaceId: WS_PERSONAL_ID,
      role: "owner",
      res: null,
    });

    const form = new FormData();
    form.append("file", makeValidJpegFile("personal.jpg"));
    form.append("altText", "Foto Prewedding Personal");

    const res = await mediaPost(
      new Request(`http://localhost/api/dashboard/invitations/${INV_PERSONAL_ID}/media`, {
        method: "POST",
        body: form,
      }),
      { params: Promise.resolve({ id: INV_PERSONAL_ID }) }
    );
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.asset.storagePath).toMatch(new RegExp(`^invitations/${INV_PERSONAL_ID}/media/`));
    expect(json.asset.publicUrl).toContain(`/storage/v1/object/public/invitation-media/${json.asset.storagePath}`);
    expect(fake.insertedAssets).toHaveLength(1);
    expect(fake.insertedAssets[0]!.workspace_id).toBe(WS_PERSONAL_ID);
    expect(fake.removedPaths).toHaveLength(0);
  });

  it("2) Reseller uploads photo cleanly via dashboard media endpoint AND customer share-edit endpoint", async () => {
    const fakeDashboard = createFakeMediaSupabase({
      invRow: { workspace_id: WS_RESELLER_ID, is_legacy_root: false },
    });
    mockRequireWorkspaceRole.mockResolvedValue({
      ctx: { user: { id: USER_ID }, supabase: fakeDashboard.supabase },
      workspaceId: WS_RESELLER_ID,
      role: "owner",
      res: null,
    });

    const form1 = new FormData();
    form1.append("file", makeValidJpegFile("reseller.jpg"));
    const dashRes = await mediaPost(
      new Request(`http://localhost/api/dashboard/invitations/${INV_RESELLER_ID}/media`, {
        method: "POST",
        body: form1,
      }),
      { params: Promise.resolve({ id: INV_RESELLER_ID }) }
    );
    expect(dashRes.status).toBe(201);
    expect(fakeDashboard.insertedAssets[0]!.workspace_id).toBe(WS_RESELLER_ID);

    // Reseller Model 2 Customer Assisted Share Link upload
    const shareDb = {
      storage: {
        from: vi.fn(() => ({
          upload: vi.fn(async () => ({ error: null })),
          remove: vi.fn(async () => ({ error: null })),
        })),
      },
      from: vi.fn((table: string) => {
        if (table === "invitations") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(async () => ({
                  data: { is_legacy_root: false },
                  error: null,
                })),
              })),
            })),
          };
        }
        return {
          select: vi.fn(() => ({
            eq: vi.fn(async () => ({ data: [], error: null })),
          })),
          insert: vi.fn(() => ({
            select: vi.fn(() => ({
              single: vi.fn(async () => ({ data: { id: ASSET_ID }, error: null })),
            })),
          })),
          delete: vi.fn(() => ({ eq: vi.fn(async () => ({ error: null })) })),
        };
      }),
    };
    mockGetWorkspaceTenantType.mockResolvedValue("reseller");
    mockServiceClient.mockReturnValue(shareDb);
    mockResolveInvitationByEditToken.mockResolvedValue({
      ok: true,
      data: {
        invitationId: INV_RESELLER_ID,
        workspaceId: WS_RESELLER_ID,
        linkId: "link-1",
        scopes: ["content", "media"],
      },
    });
    mockApplyUploadedMediaToDraftViaEditToken.mockResolvedValue({
      ok: true,
      data: {
        updatedAt: "2026-12-22T10:00:00.000Z",
        slot: "cover",
        publicUrl: "https://example.supabase.co/storage/v1/object/public/invitation-media/invitations/x/share.jpg",
      },
    });

    const form2 = new FormData();
    form2.append("slot", "cover");
    form2.append("file", makeValidJpegFile("client-cover.jpg"));
    const shareRes = await shareMediaPost(
      new Request("http://localhost/api/share/edit/token123/media", {
        method: "POST",
        body: form2,
      }),
      { params: Promise.resolve({ token: "token123" }) }
    );
    expect(shareRes.status).toBe(201);
  });

  it("3 & 5) Replacing and multi-uploading photos keep existing photos intact and generate unique paths", async () => {
    const fake = createFakeMediaSupabase({
      invRow: { workspace_id: WS_PERSONAL_ID, is_legacy_root: false },
    });
    mockRequireWorkspaceRole.mockResolvedValue({
      ctx: { user: { id: USER_ID }, supabase: fake.supabase },
      workspaceId: WS_PERSONAL_ID,
      role: "owner",
      res: null,
    });

    const urls: string[] = [];
    for (let i = 0; i < 3; i++) {
      const form = new FormData();
      form.append("file", makeValidJpegFile(`photo-${i}.jpg`));
      const res = await mediaPost(
        new Request(`http://localhost/api/dashboard/invitations/${INV_PERSONAL_ID}/media`, {
          method: "POST",
          body: form,
        }),
        { params: Promise.resolve({ id: INV_PERSONAL_ID }) }
      );
      expect(res.status).toBe(201);
      const json = await res.json();
      urls.push(json.asset.storagePath);
    }

    expect(new Set(urls).size).toBe(3);
    expect(fake.uploadedPaths).toHaveLength(3);
    expect(fake.removedPaths).toHaveLength(0);
  });

  it("4) Deletes invitation photo metadata and storage object safely", async () => {
    const targetPath = `invitations/${INV_PERSONAL_ID}/media/old-photo.jpg`;
    const fake = createFakeMediaSupabase({
      deleteRows: [{ storage_path: targetPath }],
    });
    mockRequireWorkspaceRole.mockResolvedValue({
      ctx: { user: { id: USER_ID }, supabase: fake.supabase },
      workspaceId: WS_PERSONAL_ID,
      role: "owner",
      res: null,
    });

    const res = await mediaDelete(
      new Request(`http://localhost/api/dashboard/invitations/${INV_PERSONAL_ID}/media`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId: ASSET_ID }),
      }),
      { params: Promise.resolve({ id: INV_PERSONAL_ID }) }
    );
    expect(res.status).toBe(200);
    expect(fake.removedPaths).toEqual([targetPath]);
  });

  it("6 & 7) Rejects expired session (401) and cross-user invitation access (403) before any storage upload", async () => {
    mockRequireWorkspaceRole.mockResolvedValueOnce({
      ctx: null,
      workspaceId: null,
      role: null,
      res: NextResponse.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 }),
    });
    const form401 = new FormData();
    form401.append("file", makeValidJpegFile());
    const res401 = await mediaPost(
      new Request(`http://localhost/api/dashboard/invitations/${INV_PERSONAL_ID}/media`, {
        method: "POST",
        body: form401,
      }),
      { params: Promise.resolve({ id: INV_PERSONAL_ID }) }
    );
    expect(res401.status).toBe(401);

    mockRequireWorkspaceRole.mockResolvedValueOnce({
      ctx: null,
      workspaceId: null,
      role: null,
      res: NextResponse.json({ error: "Anda tidak memiliki akses ke undangan ini." }, { status: 403 }),
    });
    const form403 = new FormData();
    form403.append("file", makeValidJpegFile());
    const res403 = await mediaPost(
      new Request(`http://localhost/api/dashboard/invitations/${INV_RESELLER_ID}/media`, {
        method: "POST",
        body: form403,
      }),
      { params: Promise.resolve({ id: INV_RESELLER_ID }) }
    );
    expect(res403.status).toBe(403);
  });

  it("8) Rejects nonexistent invitation (404) and cleans up photobooth upload when invitation is missing/draft", async () => {
    mockRequireWorkspaceRole.mockResolvedValueOnce({
      ctx: null,
      workspaceId: null,
      role: null,
      res: NextResponse.json({ error: "Undangan tidak ditemukan." }, { status: 404 }),
    });
    const form = new FormData();
    form.append("file", makeValidJpegFile());
    const res404 = await mediaPost(
      new Request(`http://localhost/api/dashboard/invitations/${INV_PERSONAL_ID}/media`, {
        method: "POST",
        body: form,
      }),
      { params: Promise.resolve({ id: INV_PERSONAL_ID }) }
    );
    expect(res404.status).toBe(404);

    // PhotoBooth submit against nonexistent/unpublished invitation cleans up storage file
    const removedBooth: string[] = [];
    const storagePath = `invitations/${INV_PERSONAL_ID}/photos/${PHOTO_ID}.jpg`;
    mockReadBoolSetting.mockResolvedValue({ value: false });
    mockServiceClient.mockReturnValue({
      storage: {
        from: vi.fn(() => ({
          list: vi.fn(async () => ({ data: [{ name: `${PHOTO_ID}.jpg` }], error: null })),
          remove: vi.fn(async (paths: string[]) => {
            removedBooth.push(...paths);
            return { data: [], error: null };
          }),
        })),
      },
      from: vi.fn((table: string) => {
        if (table === "invitations") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(async () => ({ data: null, error: null })),
              })),
            })),
          };
        }
        throw new Error(`Unexpected table ${table}`);
      }),
    });

    const pbRes = await photoboothSubmitPost(
      new Request("http://localhost/api/photobooth/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: PHOTO_ID,
          guest_name: "Tamu",
          storage_path: storagePath,
        }),
      })
    );
    expect(pbRes.status).toBe(404);
    expect(removedBooth).toEqual([storagePath]);
  });

  it("9) Rejects invalid / spoofed / oversized files with 400 before touching storage", async () => {
    const fake = createFakeMediaSupabase({
      invRow: { workspace_id: WS_PERSONAL_ID, is_legacy_root: false },
    });
    mockRequireWorkspaceRole.mockResolvedValue({
      ctx: { user: { id: USER_ID }, supabase: fake.supabase },
      workspaceId: WS_PERSONAL_ID,
      role: "owner",
      res: null,
    });

    const invalidPayload = new File([new TextEncoder().encode("<svg>xss</svg>")], "evil.jpg", {
      type: "image/jpeg",
    });
    const form = new FormData();
    form.append("file", invalidPayload);

    const res = await mediaPost(
      new Request(`http://localhost/api/dashboard/invitations/${INV_PERSONAL_ID}/media`, {
        method: "POST",
        body: form,
      }),
      { params: Promise.resolve({ id: INV_PERSONAL_ID }) }
    );
    expect(res.status).toBe(400);
    expect(fake.uploadedPaths).toHaveLength(0);
  });

  it("10) Cleans up uploaded storage object when DB metadata save fails (dashboard + photobooth)", async () => {
    // 10a) Dashboard media: storage succeeds -> invitation_assets fails -> file removed
    const fake = createFakeMediaSupabase({
      invRow: { workspace_id: WS_PERSONAL_ID, is_legacy_root: false },
      assetErr: { code: "42501", message: "permission denied for table invitation_assets" },
    });
    mockRequireWorkspaceRole.mockResolvedValue({
      ctx: { user: { id: USER_ID }, supabase: fake.supabase },
      workspaceId: WS_PERSONAL_ID,
      role: "owner",
      res: null,
    });

    const form = new FormData();
    form.append("file", makeValidJpegFile());
    const mediaRes = await mediaPost(
      new Request(`http://localhost/api/dashboard/invitations/${INV_PERSONAL_ID}/media`, {
        method: "POST",
        body: form,
      }),
      { params: Promise.resolve({ id: INV_PERSONAL_ID }) }
    );
    expect(mediaRes.status).toBe(500);
    expect(fake.uploadedPaths).toHaveLength(1);
    expect(fake.removedPaths).toEqual(fake.uploadedPaths);

    // 10b) PhotoBooth submit: storage succeeds -> photobooth_photos insert fails -> file removed
    const removedBooth: string[] = [];
    const pbPath = `invitations/${INV_PERSONAL_ID}/photos/${PHOTO_ID}.jpg`;
    mockReadBoolSetting.mockResolvedValue({ value: true });
    mockGetWorkspaceTenantType.mockResolvedValue("personal");
    mockServiceClient.mockReturnValue({
      storage: {
        from: vi.fn(() => ({
          list: vi.fn(async () => ({ data: [{ name: `${PHOTO_ID}.jpg` }], error: null })),
          remove: vi.fn(async (paths: string[]) => {
            removedBooth.push(...paths);
            return { data: [], error: null };
          }),
        })),
      },
      from: vi.fn((table: string) => {
        if (table === "invitations") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                maybeSingle: vi.fn(async () => ({
                  data: {
                    id: INV_PERSONAL_ID,
                    workspace_id: WS_PERSONAL_ID,
                    status: "published",
                    is_legacy_root: false,
                    expires_at: null,
                    grace_ends_at: null,
                  },
                  error: null,
                })),
              })),
            })),
          };
        }
        if (table === "photobooth_photos") {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(async () => ({ count: 0, error: null })),
            })),
            insert: vi.fn(() => ({
              select: vi.fn(async () => ({
                data: null,
                error: { code: "23514", message: "check violation" },
              })),
            })),
          };
        }
        throw new Error(`Unexpected table ${table}`);
      }),
    });

    const pbFailRes = await photoboothSubmitPost(
      new Request("http://localhost/api/photobooth/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: PHOTO_ID,
          guest_name: "Tamu",
          storage_path: pbPath,
        }),
      })
    );
    expect(pbFailRes.status).toBe(500);
    expect(removedBooth).toEqual([pbPath]);
  });

  it("11) Migration 043 and init_kalanikah_full.sql eliminate direct anon queries on invitations without granting anon table access", () => {
    const sql043 = readFileSync("supabase/migrations/043_fix_photo_upload_permissions.sql", "utf8");
    const initSql = readFileSync("supabase/init_kalanikah_full.sql", "utf8");

    for (const sql of [sql043, initSql]) {
      expect(sql).toContain("is_invitation_published_for_public(p_invitation_id uuid)");
      expect(sql).toContain("has_published_legacy_root_invitation()");
      expect(sql).toContain("security definer");
      expect(sql).toContain("set search_path = public");
      expect(sql).toContain("grant execute on function public.is_invitation_published_for_public(uuid) to anon, authenticated, service_role");
      expect(sql).toContain("public.is_invitation_published_for_public(((storage.foldername(name))[2])::uuid)");
      expect(sql).toContain("public.has_published_legacy_root_invitation()");
      expect(sql).not.toMatch(/disable row level security/i);
      expect(sql).not.toMatch(/grant\s+select[^;]*\bpublic\.invitations\b[^;]*\bto\s+anon\b/i);
    }

    // Legacy conflicting policy dropped cleanly in 043
    expect(sql043).toContain('drop policy if exists "photobooth guests upload" on storage.objects');
  });
});

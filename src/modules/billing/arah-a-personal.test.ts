import { readFileSync } from "node:fs";
import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_PACKAGES,
  PERSONAL_INVITATION_STORAGE_MB,
  PHOTOBOOTH_DEFAULT_MAX_MB,
  PHOTOBOOTH_DEFAULT_MAX_PHOTOS,
  isCustomerVisiblePackage,
} from "./packages-catalog";
import { deriveCustomerInvitationStatus } from "./customer-status";
import { mergeEntitlements } from "./entitlements";
import { applyEntitlementsForPublicRender } from "./premium-features";
import {
  RESELLER_STANDARD_ENTITLEMENTS,
  resolveResellerEffectiveEntitlements,
} from "../reseller/point-helpers";
import { nadiaDimasDocument } from "../invitations/seeds/nadia-dimas";
import {
  MAX_PHOTOBOOTH_BYTES,
  MAX_PHOTOBOOTH_PHOTOS,
  MAX_PHOTOBOOTH_TOTAL_BYTES,
} from "@/src/lib/validation/media";

const {
  mockServiceClient,
  mockGetWorkspaceTenantType,
  mockRequireWorkspaceRole,
  mockReadBoolSetting,
  mockResolveInvitationByEditToken,
} = vi.hoisted(() => ({
  mockServiceClient: vi.fn(),
  mockGetWorkspaceTenantType: vi.fn(),
  mockRequireWorkspaceRole: vi.fn(),
  mockReadBoolSetting: vi.fn(),
  mockResolveInvitationByEditToken: vi.fn(),
}));

vi.mock("server-only", () => ({}));

vi.mock("@/src/server/db", () => ({
  serviceClient: mockServiceClient,
}));

vi.mock("@/src/server/workspace-tenant", () => ({
  getWorkspaceTenantType: mockGetWorkspaceTenantType,
}));

vi.mock("@/src/server/auth", () => ({
  requireWorkspaceRole: mockRequireWorkspaceRole,
}));

vi.mock("@/src/server/rate-limit", () => ({
  enforceRateLimit: () => null,
}));

vi.mock("@/src/server/app-settings", () => ({
  PHOTO_AUTO_APPROVE_KEY: "photobooth_auto_approve",
  readBoolSetting: mockReadBoolSetting,
}));

vi.mock("@/src/server/invitation-scope", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/src/server/invitation-scope")>();
  return {
    ...actual,
    readInvitationSlugParam: () => "",
    resolveInvitationScope: vi.fn(),
  };
});

vi.mock("@/src/modules/reseller/share-token", () => ({
  canUseEditLinkScope: (scopes: string[], target: string) => scopes.includes(target),
}));

vi.mock("@/src/modules/reseller/supabase-reseller", () => ({
  resolveInvitationByEditToken: mockResolveInvitationByEditToken,
  applyUploadedMediaToDraftViaEditToken: vi.fn(async () => ({
    ok: true,
    data: { updatedAt: "2026-12-23T00:00:00.000Z", slot: "cover", publicUrl: "https://example.supabase.co/x.jpg" },
  })),
}));

import { createWorkspaceOrder, grantEntitlementForOrder } from "./supabase-billing";
import { POST as dashboardMediaPost } from "@/app/api/dashboard/invitations/[id]/media/route";
import { POST as shareMediaPost } from "@/app/api/share/edit/[token]/media/route";
import { POST as photoboothSubmitPost } from "@/app/api/photobooth/submit/route";
import type { AuthContext } from "@/src/server/auth";

const WS_ID = "11111111-1111-4111-8111-111111111111";
const RESELLER_WS_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333333";
const INV_ID = "44444444-4444-4444-8444-444444444444";
const INV_SIBLING_ID = "55555555-5555-4555-8555-555555555555";
const PHOTO_ID = "66666666-6666-4666-8666-666666666666";

function makeValidJpegFile(size = 256, name = "photo.jpg"): File {
  const bytes = new Uint8Array(Math.max(12, size));
  bytes[0] = 0xff;
  bytes[1] = 0xd8;
  bytes[2] = 0xff;
  bytes[3] = 0xe0;
  return new File([bytes], name, { type: "image/jpeg" });
}

function createFullMockDb(options?: {
  simulatePartialUniqueConflict?: boolean;
  storageMetaSize?: number;
  photoBoothRows?: Array<Record<string, unknown>>;
  assetRows?: Array<Record<string, unknown>>;
  entitlements?: Array<Record<string, unknown>>;
  orders?: Array<Record<string, unknown>>;
  invitations?: Array<Record<string, unknown>>;
}) {
  const removedPaths: string[] = [];
  const uploadedPaths: string[] = [];

  const packagesTable = DEFAULT_PACKAGES.map((pkg) => ({
    id: pkg.id,
    code: pkg.code,
    name: pkg.name,
    tagline: pkg.tagline,
    kind: pkg.kind,
    price_idr: pkg.priceIdr,
    billing_cycle: pkg.billingCycle,
    entitlements: pkg.entitlements,
    is_active: pkg.isActive,
    is_featured: pkg.isFeatured,
    sort_order: pkg.sortOrder,
    price_version: pkg.priceVersion ?? 1,
  }));

  const tables: Record<string, Array<Record<string, unknown>>> = {
    packages: packagesTable,
    workspace_members: [
      { workspace_id: WS_ID, user_id: USER_ID, role: "owner" },
      { workspace_id: RESELLER_WS_ID, user_id: USER_ID, role: "owner" },
    ],
    invitations: structuredClone(
      options?.invitations ?? [
        {
          id: INV_ID,
          workspace_id: WS_ID,
          slug: "anya-rama",
          status: "draft",
          is_legacy_root: false,
          expires_at: null,
          grace_ends_at: null,
        },
        {
          id: INV_SIBLING_ID,
          workspace_id: WS_ID,
          slug: "bima-sari",
          status: "published",
          is_legacy_root: false,
          expires_at: null,
          grace_ends_at: null,
        },
      ]
    ),
    orders: structuredClone(options?.orders ?? []),
    entitlements: structuredClone(options?.entitlements ?? []),
    invitation_assets: structuredClone(options?.assetRows ?? []),
    photobooth_photos: structuredClone(options?.photoBoothRows ?? []),
    audit_logs: [],
  };

  const makeBuilder = (table: string) => {
    const filters: Array<(row: Record<string, unknown>) => boolean> = [];
    let pendingInsert: Array<Record<string, unknown>> | null = null;
    let pendingUpdate: Record<string, unknown> | null = null;
    let upsertOnConflict: string | null = null;
    let orderCol: string | null = null;
    let orderAsc = true;
    let rowLimit: number | null = null;

    const applyFilters = () => {
      let rows = (tables[table] ?? []).filter((row) => filters.every((fn) => fn(row)));
      if (orderCol) {
        rows = [...rows].sort((a, b) => {
          const av = String(a[orderCol!] ?? "");
          const bv = String(b[orderCol!] ?? "");
          return orderAsc ? av.localeCompare(bv) : bv.localeCompare(av);
        });
      }
      if (rowLimit !== null) {
        rows = rows.slice(0, rowLimit);
      }
      return rows;
    };

    const execute = () => {
      if (!tables[table]) tables[table] = [];

      if (pendingInsert) {
        if (upsertOnConflict && options?.simulatePartialUniqueConflict && table === "entitlements") {
          return {
            data: null,
            error: {
              code: "42P10",
              message: "there is no unique or exclusion constraint matching the ON CONFLICT specification",
            },
          };
        }

        const inserted: Array<Record<string, unknown>> = [];
        for (const item of pendingInsert) {
          const nowIso = new Date().toISOString();
          const row: Record<string, unknown> = {
            id: item.id ?? crypto.randomUUID(),
            created_at: item.created_at ?? nowIso,
            updated_at: item.updated_at ?? nowIso,
            ...item,
          };
          if (upsertOnConflict) {
            const idx = tables[table].findIndex(
              (r) => r[upsertOnConflict!] === row[upsertOnConflict!]
            );
            if (idx >= 0) {
              tables[table][idx] = { ...tables[table][idx], ...row };
              inserted.push(tables[table][idx]!);
              continue;
            }
          }
          tables[table].push(row);
          inserted.push(row);
        }
        return { data: inserted, count: inserted.length, error: null };
      }

      if (pendingUpdate) {
        const matched = applyFilters();
        for (const row of matched) Object.assign(row, pendingUpdate);
        return { data: matched, count: matched.length, error: null };
      }

      const matched = applyFilters();
      return { data: matched, count: matched.length, error: null };
    };

    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: (col: string, val: unknown) => {
        filters.push((row) => row[col] === val);
        return builder;
      },
      in: (col: string, vals: unknown[]) => {
        filters.push((row) => vals.includes(row[col]));
        return builder;
      },
      order: (col: string, opts?: { ascending?: boolean }) => {
        orderCol = col;
        orderAsc = opts?.ascending !== false;
        return builder;
      },
      limit: (n: number) => {
        rowLimit = n;
        return builder;
      },
      insert: (payload: Record<string, unknown> | Array<Record<string, unknown>>) => {
        pendingInsert = Array.isArray(payload) ? payload : [payload];
        return builder;
      },
      upsert: (
        payload: Record<string, unknown> | Array<Record<string, unknown>>,
        opts?: { onConflict?: string }
      ) => {
        pendingInsert = Array.isArray(payload) ? payload : [payload];
        upsertOnConflict = opts?.onConflict ?? null;
        return builder;
      },
      update: (payload: Record<string, unknown>) => {
        pendingUpdate = payload;
        return builder;
      },
      maybeSingle: () => {
        const res = execute();
        return Promise.resolve({ data: res.data?.[0] ?? null, error: res.error });
      },
      single: () => {
        const res = execute();
        return Promise.resolve({ data: res.data?.[0] ?? null, error: res.error });
      },
      then: (
        resolve: (value: { data: Array<Record<string, unknown>> | null; count?: number; error: unknown }) => unknown,
        reject?: (reason: unknown) => unknown
      ) => Promise.resolve(execute()).then(resolve, reject),
    };
    return builder;
  };

  return {
    tables,
    removedPaths,
    uploadedPaths,
    storage: {
      from: vi.fn(() => ({
        list: vi.fn(async (_folder: string, opts?: { search?: string }) => ({
          data: [
            {
              name: opts?.search ?? `${PHOTO_ID}.jpg`,
              ...(options?.storageMetaSize !== undefined
                ? { metadata: { size: options.storageMetaSize } }
                : {}),
            },
          ],
          error: null,
        })),
        upload: vi.fn(async (path: string) => {
          uploadedPaths.push(path);
          return { data: { path }, error: null };
        }),
        remove: vi.fn(async (paths: string[]) => {
          removedPaths.push(...paths);
          return { data: [], error: null };
        }),
      })),
    },
    from: (table: string) => makeBuilder(table),
  };
}

function makeAuth(db: ReturnType<typeof createFullMockDb>): AuthContext {
  return {
    user: { id: USER_ID, email: "couple@kalanikah.id" },
    supabase: db,
    isPlatformAdmin: false,
  } as unknown as AuthContext;
}

describe("Arah A regression matrix — Personal Lama, Personal Baru, and Reseller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    mockReadBoolSetting.mockResolvedValue({ value: true });
    mockGetWorkspaceTenantType.mockResolvedValue("personal");
  });

  describe("1) Non-destructive migration 045 & Personal Lama backward compatibility", () => {
    it("archives premium without deleting rows or modifying add-on/reseller prices, and keeps legacy Premium grants intact", async () => {
      const sql045 = readFileSync(
        "supabase/migrations/045_single_personal_plan_and_split_photobooth_quota.sql",
        "utf8"
      );
      expect(sql045).toContain("where code = 'premium'");
      expect(sql045).toContain("is_active = false");
      expect(sql045).toContain("where code = 'basic'");
      expect(sql045).toContain("maxPhotoBoothPhotos");
      expect(sql045).toContain("maxPhotoBoothMb");
      expect(sql045).toContain("file_size_limit = 2097152");
      expect(sql045).toContain("has_photobooth_entitlement_for_public");
      expect(sql045).not.toMatch(/delete\s+from\s+public\.packages/i);
      expect(sql045).not.toMatch(/delete\s+from\s+public\.orders/i);
      expect(sql045).not.toMatch(/delete\s+from\s+public\.entitlements/i);
      expect(sql045).not.toMatch(/drop\s+table/i);

      const premiumPkg = DEFAULT_PACKAGES.find((p) => p.code === "premium")!;
      expect(premiumPkg.isActive).toBe(false);
      expect(premiumPkg.priceIdr).toBe(89000);
      expect(premiumPkg.entitlements.removeBranding).toBe(true);
      expect(premiumPkg.entitlements.maxStorageMb).toBe(1000);
      expect(isCustomerVisiblePackage(premiumPkg)).toBe(false);

      // Legacy Premium customer remains Premium with 1000 MB and removeBranding: true
      const legacyPremEnt = mergeEntitlements([
        { isActive: true, features: premiumPkg.entitlements },
      ]);
      expect(legacyPremEnt.removeBranding).toBe(true);
      expect(legacyPremEnt.maxStorageMb).toBe(1000);

      const legacySummary = deriveCustomerInvitationStatus({
        invitation: {
          id: "inv-legacy-prem",
          status: "published",
          publishedAt: "2026-01-01T00:00:00Z",
          expiresAt: "2027-01-01T00:00:00Z",
        },
        entitlements: legacyPremEnt,
        nowMs: Date.parse("2026-06-01T00:00:00Z"),
      });
      expect(legacySummary.packageTier).toBe("premium");
      expect(legacySummary.packageLabel).toBe("Premium");

      // Public render sanitizer removes KalaNikah maker for legacy Premium
      const docWithMaker = structuredClone(nadiaDimasDocument);
      docWithMaker.maker = { name: "KalaNikah" };
      expect(applyEntitlementsForPublicRender(docWithMaker, legacyPremEnt).maker).toBeUndefined();

      // New purchases targeting retired `premium` are blocked cleanly with 400
      const db = createFullMockDb();
      mockServiceClient.mockReturnValue(db);
      const auth = makeAuth(db);
      const res = await createWorkspaceOrder(auth, {
        workspaceId: WS_ID,
        invitationId: INV_ID,
        packageCode: "premium",
      });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.status).toBe(400);

      // New purchases targeting retired `addon-custom-domain` are blocked cleanly with 400
      const customDomainRes = await createWorkspaceOrder(auth, {
        workspaceId: WS_ID,
        invitationId: INV_ID,
        packageCode: "addon-custom-domain",
      });
      expect(customDomainRes.ok).toBe(false);
      if (!customDomainRes.ok) expect(customDomainRes.status).toBe(400);

      const customDomainBundleRes = await createWorkspaceOrder(auth, {
        workspaceId: WS_ID,
        invitationId: INV_ID,
        packageCode: "basic",
        addonPackageCodes: ["addon-custom-domain"],
      });
      expect(customDomainBundleRes.ok).toBe(false);
      if (!customDomainBundleRes.ok) expect(customDomainBundleRes.status).toBe(400);
    });

    it("guards MinimalOpening and PhotoWall against hardcoded KalaNikah branding leaks", () => {
      const openingSrc = readFileSync(
        "src/templates/minimal-ivory/components/MinimalOpening.tsx",
        "utf8"
      );
      expect(openingSrc).toContain("props.maker === undefined");
      expect(openingSrc).not.toContain("<span>KalaNikah // Modern Grid</span>");

      const wallSrc = readFileSync("src/components/photobooth/PhotoWall.tsx", "utf8");
      expect(wallSrc).toContain("const resolvedMaker = invitationSlug");
      expect(wallSrc).toContain("resolvePreviewImageUrl(photoUrl(p.storage_path), 384)");
      expect(wallSrc).toContain("POLL_SUBSCRIBED_MS = 60000");
      expect(wallSrc).toContain("POLL_FALLBACK_MS = 20000");

      const wallPageSrc = readFileSync("app/i/[slug]/wall/page.tsx", "utf8");
      expect(wallPageSrc).toContain("maker={doc.maker ?? null}");
    });
  });

  describe("2) Personal Baru — single Rp79k plan (coret Rp129k), bundled checkout, idempotency, and split quotas", () => {
    it("exposes single Personal plan (Rp79k, compare-at Rp129k, 200 MB) and adds subtle KalaNikah branding on public render", () => {
      const visiblePaidPlans = DEFAULT_PACKAGES.filter(
        (p) => p.kind === "plan" && p.priceIdr > 0 && isCustomerVisiblePackage(p)
      );
      expect(visiblePaidPlans).toHaveLength(1);
      expect(visiblePaidPlans[0]!.code).toBe("basic");
      expect(visiblePaidPlans[0]!.name).toBe("Paket Personal");
      expect(visiblePaidPlans[0]!.priceIdr).toBe(79000);
      expect(visiblePaidPlans[0]!.compareAtPriceIdr).toBe(129000);
      expect(visiblePaidPlans[0]!.entitlements.maxStorageMb).toBe(PERSONAL_INVITATION_STORAGE_MB);
      expect(visiblePaidPlans[0]!.entitlements.removeBranding).toBe(false);

      const personalEnt = mergeEntitlements([
        { isActive: true, features: visiblePaidPlans[0]!.entitlements },
      ]);
      const docWithoutMaker = structuredClone(nadiaDimasDocument);
      delete docWithoutMaker.maker;
      const sanitized = applyEntitlementsForPublicRender(docWithoutMaker, personalEnt);
      expect(sanitized.maker).toEqual({ name: "KalaNikah" });
    });

    it("creates 1 combined order + grants idempotent combined entitlements across webhook/sync retries", async () => {
      const db = createFullMockDb({ simulatePartialUniqueConflict: true });
      mockServiceClient.mockReturnValue(db);
      const auth = makeAuth(db);

      // Bundled checkout: Paket Personal (Rp49k) + Bundel PhotoBooth & PhotoWall (Rp45k) = Rp94k in 1 order
      const created = await createWorkspaceOrder(auth, {
        workspaceId: WS_ID,
        invitationId: INV_ID,
        packageCode: "basic",
        addonPackageCodes: ["addon-photobooth-bundle"],
      });
      expect(created.ok).toBe(true);
      if (!created.ok) return;
      expect(created.data.reused).toBe(false);
      expect(created.data.order.packageCode).toBe("basic");
      expect(created.data.order.finalAmountIdr).toBe(148000);
      expect(created.data.order.bundledAddonCodes).toEqual(["addon-photobooth-bundle"]);
      expect(db.tables.orders).toHaveLength(1);

      // Same bundled selection reuses the pending order; different add-on selection creates new order
      const reused = await createWorkspaceOrder(auth, {
        workspaceId: WS_ID,
        invitationId: INV_ID,
        packageCode: "basic",
        addonPackageCodes: ["addon-photobooth-bundle"],
      });
      expect(reused.ok).toBe(true);
      if (reused.ok) {
        expect(reused.data.reused).toBe(true);
        expect(reused.data.order.id).toBe(created.data.order.id);
      }

      const rawOrderRow = db.tables.orders[0]!;
      // Simulate duplicate webhook/sync invocations under partial-unique-index fallback
      const g1 = await grantEntitlementForOrder(db as never, rawOrderRow, null);
      const g2 = await grantEntitlementForOrder(db as never, rawOrderRow, null);
      expect(g1.ok).toBe(true);
      expect(g2.ok).toBe(true);
      expect(db.tables.entitlements).toHaveLength(1);

      const granted = db.tables.entitlements[0]!;
      const features = granted.features as Record<string, unknown>;
      expect(features.canPublish).toBe(true);
      expect(features.maxStorageMb).toBe(200);
      expect(features.photoBooth).toBe(true);
      expect(features.photoWall).toBe(true);
      expect(features.maxPhotoBoothPhotos).toBe(PHOTOBOOTH_DEFAULT_MAX_PHOTOS);
      expect(features.maxPhotoBoothMb).toBe(PHOTOBOOTH_DEFAULT_MAX_MB);
      expect(features.removeBranding).toBe(false);
    });

    it("enforces 200 MB invitation media quota per invitation (dashboard + share-edit) without sibling leakage", async () => {
      const db = createFullMockDb({
        entitlements: [
          {
            id: "ent-1",
            workspace_id: WS_ID,
            invitation_id: INV_ID,
            source_type: "order",
            package_code: "basic",
            features: DEFAULT_PACKAGES.find((p) => p.code === "basic")!.entitlements,
            expires_at: null,
            is_active: true,
            created_at: "2026-12-23T00:00:00Z",
          },
          {
            id: "ent-2",
            workspace_id: WS_ID,
            invitation_id: INV_SIBLING_ID,
            source_type: "order",
            package_code: "basic",
            features: DEFAULT_PACKAGES.find((p) => p.code === "basic")!.entitlements,
            expires_at: null,
            is_active: true,
            created_at: "2026-12-23T00:00:00Z",
          },
        ],
        // INV_ID already at 200 MB; sibling INV_SIBLING_ID at 0 MB
        assetRows: [
          {
            id: "asset-full",
            workspace_id: WS_ID,
            invitation_id: INV_ID,
            byte_size: 200 * 1024 * 1024,
          },
        ],
      });
      mockServiceClient.mockReturnValue(db);
      mockRequireWorkspaceRole.mockImplementation(async (invId: string) => ({
        ctx: { user: { id: USER_ID }, supabase: db },
        workspaceId: WS_ID,
        role: "owner",
        invitationId: invId,
        res: null,
      }));

      // Dashboard upload on INV_ID over 200 MB -> rejected 403 before touching storage
      const formFull = new FormData();
      formFull.append("file", makeValidJpegFile(512));
      const fullRes = await dashboardMediaPost(
        new Request(`http://localhost/api/dashboard/invitations/${INV_ID}/media`, {
          method: "POST",
          body: formFull,
        }),
        { params: Promise.resolve({ id: INV_ID }) }
      );
      expect(fullRes.status).toBe(403);
      expect(db.uploadedPaths).toHaveLength(0);

      // Sibling invitation INV_SIBLING_ID in same workspace still has its own 200 MB -> succeeds
      const formSibling = new FormData();
      formSibling.append("file", makeValidJpegFile(512));
      const sibRes = await dashboardMediaPost(
        new Request(`http://localhost/api/dashboard/invitations/${INV_SIBLING_ID}/media`, {
          method: "POST",
          body: formSibling,
        }),
        { params: Promise.resolve({ id: INV_SIBLING_ID }) }
      );
      expect(sibRes.status).toBe(201);

      // Share-edit media route also enforces the 200 MB quota on INV_ID -> 403
      mockResolveInvitationByEditToken.mockResolvedValue({
        ok: true,
        data: {
          invitationId: INV_ID,
          workspaceId: WS_ID,
          linkId: "link-share-1",
          scopes: ["content", "media"],
        },
      });
      const formShare = new FormData();
      formShare.append("slot", "cover");
      formShare.append("file", makeValidJpegFile(512));
      const shareRes = await shareMediaPost(
        new Request("http://localhost/api/share/edit/token-share/media", {
          method: "POST",
          body: formShare,
        }),
        { params: Promise.resolve({ token: "token-share" }) }
      );
      expect(shareRes.status).toBe(403);
    });

    it("enforces PhotoBooth 2 MB/photo, 300 photos OR 250 MB combined cap independently from invitation media", async () => {
      expect(MAX_PHOTOBOOTH_BYTES).toBe(2 * 1024 * 1024);
      expect(MAX_PHOTOBOOTH_PHOTOS).toBe(300);
      expect(MAX_PHOTOBOOTH_TOTAL_BYTES).toBe(250 * 1024 * 1024);

      const pbEnt = {
        id: "ent-pb",
        workspace_id: WS_ID,
        invitation_id: INV_ID,
        source_type: "order",
        package_code: "addon-photobooth-bundle",
        features: {
          canPublish: true,
          maxStorageMb: 200,
          photoBooth: true,
          photoWall: true,
          maxPhotoBoothPhotos: 300,
          maxPhotoBoothMb: 250,
        },
        expires_at: null,
        is_active: true,
        created_at: "2026-12-23T00:00:00Z",
      };

      const storagePath = `invitations/${INV_ID}/photos/${PHOTO_ID}.jpg`;

      // A) Single photo > 2 MB rejected with 413 + storage cleanup
      const dbTooLarge = createFullMockDb({
        invitations: [
          {
            id: INV_ID,
            workspace_id: WS_ID,
            slug: "anya-rama",
            status: "published",
            is_legacy_root: false,
            expires_at: null,
            grace_ends_at: null,
          },
        ],
        entitlements: [pbEnt],
        storageMetaSize: MAX_PHOTOBOOTH_BYTES + 1024,
      });
      mockServiceClient.mockReturnValue(dbTooLarge);
      const resTooLarge = await photoboothSubmitPost(
        new Request("http://localhost/api/photobooth/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: PHOTO_ID, guest_name: "Tamu", storage_path: storagePath }),
        })
      );
      expect(resTooLarge.status).toBe(413);
      expect(dbTooLarge.removedPaths).toEqual([storagePath]);

      // B) Even when invitation media (invitation_assets) is full at 200 MB, PhotoBooth succeeds using its separate 250 MB / 300-photo quota!
      const dbFullInvMedia = createFullMockDb({
        invitations: [
          {
            id: INV_ID,
            workspace_id: WS_ID,
            slug: "anya-rama",
            status: "published",
            is_legacy_root: false,
            expires_at: null,
            grace_ends_at: null,
          },
        ],
        entitlements: [pbEnt],
        assetRows: [{ id: "full-inv", workspace_id: WS_ID, invitation_id: INV_ID, byte_size: 200 * 1024 * 1024 }],
        storageMetaSize: 600_000,
      });
      mockServiceClient.mockReturnValue(dbFullInvMedia);
      const resSeparateQuota = await photoboothSubmitPost(
        new Request("http://localhost/api/photobooth/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: PHOTO_ID, guest_name: "Tamu", storage_path: storagePath }),
        })
      );
      expect(resSeparateQuota.status).toBe(200);
      expect(dbFullInvMedia.tables.photobooth_photos[0]?.byte_size).toBe(600_000);

      // C) 250 MB PhotoBooth quota hit with only 130 photos (< 300) -> 429 + cleanup
      const photosAt250Mb = Array.from({ length: 126 }, (_, idx) => ({
        id: `p-${idx}`,
        invitation_id: INV_ID,
        byte_size: 2_000_000, // 252 MB total? Wait: 125 * 2,097,152 = 262,144,000 bytes (250 MB)
      }));
      const dbAt250Mb = createFullMockDb({
        invitations: [
          {
            id: INV_ID,
            workspace_id: WS_ID,
            slug: "anya-rama",
            status: "published",
            is_legacy_root: false,
            expires_at: null,
            grace_ends_at: null,
          },
        ],
        entitlements: [pbEnt],
        photoBoothRows: photosAt250Mb,
        storageMetaSize: 1_500_000,
      });
      // Make exact 250 MB across those rows
      dbAt250Mb.tables.photobooth_photos = Array.from({ length: 125 }, (_, idx) => ({
        id: `pm-${idx}`,
        invitation_id: INV_ID,
        byte_size: 2 * 1024 * 1024, // exactly 250 MB
      }));
      mockServiceClient.mockReturnValue(dbAt250Mb);
      const resMbFull = await photoboothSubmitPost(
        new Request("http://localhost/api/photobooth/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: PHOTO_ID, guest_name: "Tamu", storage_path: storagePath }),
        })
      );
      expect(resMbFull.status).toBe(429);
      expect(dbAt250Mb.removedPaths).toEqual([storagePath]);

      // D) 300 photos hit with small size (~100 KB each) -> 429 + cleanup
      const photosAt300 = Array.from({ length: 300 }, (_, idx) => ({
        id: `pc-${idx}`,
        invitation_id: INV_ID,
        byte_size: 100_000,
      }));
      const dbAt300Photos = createFullMockDb({
        invitations: [
          {
            id: INV_ID,
            workspace_id: WS_ID,
            slug: "anya-rama",
            status: "published",
            is_legacy_root: false,
            expires_at: null,
            grace_ends_at: null,
          },
        ],
        entitlements: [pbEnt],
        photoBoothRows: photosAt300,
        storageMetaSize: 100_000,
      });
      mockServiceClient.mockReturnValue(dbAt300Photos);
      const resCountFull = await photoboothSubmitPost(
        new Request("http://localhost/api/photobooth/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: PHOTO_ID, guest_name: "Tamu", storage_path: storagePath }),
        })
      );
      expect(resCountFull.status).toBe(429);
      expect(dbAt300Photos.removedPaths).toEqual([storagePath]);
    });
  });

  describe("3) Reseller isolation, 500 MB media quota, and white-label branding", () => {
    it("blocks Reseller from Personal Midtrans checkout, preserves 500 MB media quota, and keeps custom white-label maker intact", async () => {
      mockGetWorkspaceTenantType.mockResolvedValue("reseller");
      const db = createFullMockDb({
        invitations: [
          {
            id: INV_ID,
            workspace_id: RESELLER_WS_ID,
            slug: "reseller-event",
            status: "published",
            is_legacy_root: false,
            expires_at: null,
            grace_ends_at: null,
          },
        ],
        // 250 MB used — would fail 200 MB Personal limit, MUST succeed under 500 MB Reseller limit
        assetRows: [
          {
            id: "reseller-used-250mb",
            workspace_id: RESELLER_WS_ID,
            invitation_id: INV_ID,
            byte_size: 250 * 1024 * 1024,
          },
        ],
      });
      mockServiceClient.mockReturnValue(db);
      const auth = makeAuth(db);

      const personalCheckout = await createWorkspaceOrder(auth, {
        workspaceId: RESELLER_WS_ID,
        invitationId: INV_ID,
        packageCode: "basic",
      });
      expect(personalCheckout.ok).toBe(false);
      if (!personalCheckout.ok) expect(personalCheckout.status).toBe(403);

      mockRequireWorkspaceRole.mockResolvedValue({
        ctx: { user: { id: USER_ID }, supabase: db },
        workspaceId: RESELLER_WS_ID,
        role: "owner",
        res: null,
      });

      const form = new FormData();
      form.append("file", makeValidJpegFile(1024));
      const mediaRes = await dashboardMediaPost(
        new Request(`http://localhost/api/dashboard/invitations/${INV_ID}/media`, {
          method: "POST",
          body: form,
        }),
        { params: Promise.resolve({ id: INV_ID }) }
      );
      expect(mediaRes.status).toBe(201);

      // Whitelabel custom maker preserved even when removeBranding is true on Reseller/Whitelabel
      const resellerEnt = resolveResellerEffectiveEntitlements({
        ...RESELLER_STANDARD_ENTITLEMENTS,
        removeBranding: true,
      });
      expect(resellerEnt.maxStorageMb).toBe(500);
      const whiteLabelDoc = structuredClone(nadiaDimasDocument);
      whiteLabelDoc.maker = { name: "Studio Rona", url: "https://studiorona.id" };
      const rendered = applyEntitlementsForPublicRender(whiteLabelDoc, resellerEnt);
      expect(rendered.maker).toEqual({ name: "Studio Rona", url: "https://studiorona.id" });
    });
  });
});

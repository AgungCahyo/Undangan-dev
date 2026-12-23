import { NextResponse } from "next/server";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { PHOTO_AUTO_APPROVE_KEY, readBoolSetting } from "@/src/server/app-settings";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { readInvitationSlugParam, resolveInvitationScope } from "@/src/server/invitation-scope";
import { validatePhotoSubmissionPath } from "@/src/lib/validation/public-inputs";
import { PHOTO_COLUMNS } from "@/src/types/photo";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";
import { getWorkspaceTenantType } from "@/src/server/workspace-tenant";
import {
  deriveResellerInvitationLifecycle,
  resolveResellerEffectiveEntitlements,
} from "@/src/modules/reseller/point-helpers";
import {
  evaluatePublicationLifecycle,
  isPublicationExpiryEnforced,
} from "@/src/modules/billing/publication-lifecycle";

/**
 * Guest photo registration. Verifies the uploaded file actually exists in
 * Supabase Storage before recording metadata, enforces strict path rules
 * (supporting both legacy `{uuid}.jpg` and tenant-prefixed paths), and always
 * determines moderation status on the server.
 */
export const dynamic = "force-dynamic";

const BUCKET = "photobooth";
const COLUMNS = PHOTO_COLUMNS;
const SUBMIT_RATE_RULE = {
  bucket: "photobooth-submit",
  limit: 10,
  windowMs: 10 * 60 * 1000,
};

async function cleanupUploadedPhoto(
  db: NonNullable<ReturnType<typeof serviceClient>>,
  storagePath: string
) {
  try {
    const { error } = await db.storage.from(BUCKET).remove([storagePath]);
    if (error) {
      console.warn("[photobooth/submit] Failed to clean up rejected storage object:", {
        storagePath,
        message: error.message,
      });
    }
  } catch (err) {
    console.warn("[photobooth/submit] Exception during rejected storage cleanup:", {
      storagePath,
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, SUBMIT_RATE_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) return fail("SUPABASE_SERVICE_ROLE_KEY belum diset di server.", 500);

  const body = await readJson<{
    id?: unknown;
    guest_name?: unknown;
    storage_path?: unknown;
    invitationSlug?: unknown;
  }>(req);

  const pathCheck = validatePhotoSubmissionPath(body.id, body.storage_path);
  if (!pathCheck.ok) {
    return fail(pathCheck.error, 400);
  }

  const guest_name =
    typeof body.guest_name === "string"
      ? body.guest_name.replace(/\s+/g, " ").trim().slice(0, 60) || "Tamu"
      : "Tamu";

  // Verify the file actually exists in Storage before registering a DB row.
  const folder =
    pathCheck.kind === "tenant" ? `invitations/${pathCheck.invitationId}/photos` : "";
  const fileName = `${pathCheck.id}.jpg`;
  const { data: listed, error: listErr } = await db.storage
    .from(BUCKET)
    .list(folder, { search: fileName, limit: 1 });
  const fileExists = !listErr && Boolean(listed?.some((item) => item.name === fileName));
  if (!fileExists) {
    return fail("File foto belum ditemukan di penyimpanan.", 400);
  }

  // Admin can switch on auto-approve; any read problem falls back to manual review.
  const autoApprove = (await readBoolSetting(db, PHOTO_AUTO_APPROVE_KEY)).value;

  const rawSlug =
    readInvitationSlugParam(req) ||
    (typeof body.invitationSlug === "string" ? body.invitationSlug.trim() : "");

  const insertRow: Record<string, unknown> = {
    id: pathCheck.id,
    guest_name,
    storage_path: pathCheck.storagePath,
    consent: true,
    status: autoApprove ? "approved" : "pending",
  };
  if (pathCheck.kind === "tenant") {
    insertRow.invitation_id = pathCheck.invitationId;
  } else {
    const scope = await resolveInvitationScope(db, {
      slug: rawSlug || undefined,
      requirePublished: Boolean(rawSlug),
    });
    if (!scope.ok) {
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail(scope.error, scope.status);
    }
    if (scope.invitationId) insertRow.invitation_id = scope.invitationId;
  }

  const targetInvitationId = insertRow.invitation_id as string | undefined;
  if (targetInvitationId) {
    const { data: invRow, error: invErr } = await db
      .from("invitations")
      .select("id, workspace_id, status, is_legacy_root, expires_at, grace_ends_at")
      .eq("id", targetInvitationId)
      .maybeSingle();
    if (invErr) {
      console.error("[photobooth/submit] Failed to query target invitation:", {
        invitationId: targetInvitationId,
        code: invErr.code,
        message: invErr.message,
      });
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail("Gagal memverifikasi undangan tujuan.", 500);
    }
    if (!invRow || (!invRow.is_legacy_root && invRow.status !== "published")) {
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail("Undangan belum aktif atau tidak ditemukan.", 404);
    }

    const tenantType = await getWorkspaceTenantType(db, String(invRow.workspace_id));
    const isResellerTenant =
      (tenantType === "reseller" || tenantType === "whitelabel") && !invRow.is_legacy_root;

    if (isResellerTenant) {
      const life = deriveResellerInvitationLifecycle({
        status: String(invRow.status),
        isLegacyRoot: false,
        expiresAt: invRow.expires_at ? String(invRow.expires_at) : null,
      });
      if (!life.isPubliclyAccessible) {
        await cleanupUploadedPhoto(db, pathCheck.storagePath);
        return fail("Masa aktif undangan telah berakhir.", 403);
      }
    } else if (isPublicationExpiryEnforced()) {
      const life = evaluatePublicationLifecycle({
        status: String(invRow.status),
        isLegacyRoot: Boolean(invRow.is_legacy_root),
        expiresAt: invRow.expires_at ? String(invRow.expires_at) : null,
        graceEndsAt: invRow.grace_ends_at ? String(invRow.grace_ends_at) : null,
      });
      if (!life.isPubliclyAccessible) {
        await cleanupUploadedPhoto(db, pathCheck.storagePath);
        return fail("Masa aktif undangan telah berakhir.", 403);
      }
    }

    const entRes = await getInvitationEntitlements(
      db,
      String(invRow.id),
      String(invRow.workspace_id),
      { isLegacyRoot: Boolean(invRow.is_legacy_root) }
    );
    const effective = isResellerTenant
      ? resolveResellerEffectiveEntitlements(entRes.effective)
      : entRes.effective;
    if (!effective.photoBooth) {
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail("Add-on PhotoBooth belum aktif untuk undangan ini.", 403);
    }

    const maxPhotos = invRow.is_legacy_root
      ? 1000
      : effective.maxStorageMb >= 1000
        ? 500
        : effective.maxStorageMb >= 500
          ? 300
          : 200;
    const { count: existingPhotoCount } = await db
      .from("photobooth_photos")
      .select("id", { count: "exact", head: true })
      .eq("invitation_id", targetInvitationId);
    if (typeof existingPhotoCount === "number" && existingPhotoCount >= maxPhotos) {
      await cleanupUploadedPhoto(db, pathCheck.storagePath);
      return fail(
        `Batas jumlah foto PhotoBooth untuk undangan ini (${maxPhotos} foto) telah tercapai.`,
        429
      );
    }
  }

  const { data, error } = await db
    .from("photobooth_photos")
    .insert(insertRow)
    .select(COLUMNS);

  if (error) {
    if (error.code === "23505") {
      return fail("Foto sudah terdaftar.", 409);
    }
    console.error("[photobooth/submit] Failed to insert photobooth_photos row:", {
      invitationId: targetInvitationId ?? null,
      code: error.code,
      message: error.message,
    });
    await cleanupUploadedPhoto(db, pathCheck.storagePath);
    return fail("Foto gagal dicatat. Silakan coba lagi.", 500);
  }
  if (!data?.length) {
    await cleanupUploadedPhoto(db, pathCheck.storagePath);
    return fail("Foto gagal dicatat. Silakan coba lagi.", 500);
  }
  return NextResponse.json({ photo: data[0] });
}

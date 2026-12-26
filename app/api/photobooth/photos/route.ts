import { NextResponse } from "next/server";
import { fail } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { readInvitationSlugParam, resolveInvitationScope } from "@/src/server/invitation-scope";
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

export const dynamic = "force-dynamic";

const READ_RATE_RULE = {
  bucket: "public-photobooth-read",
  limit: 120,
  windowMs: 60 * 1000,
};

/**
 * Public PhotoWall read endpoint: returns ONLY `approved` photos scoped strictly
 * to the requested invitation (`?invitation=<slug>`) or legacy root.
 */
export async function GET(req: Request) {
  const limited = enforceRateLimit(req, READ_RATE_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) {
    return NextResponse.json(
      { photos: [], notConfigured: true },
      { status: 503, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const slug = readInvitationSlugParam(req);
  const scope = await resolveInvitationScope(db, {
    slug: slug || undefined,
    requirePublished: Boolean(slug),
  });
  if (!scope.ok) return fail(scope.error, scope.status);

  if (scope.invitationId) {
    const { data: invRow } = await db
      .from("invitations")
      .select("id, workspace_id, status, is_legacy_root, expires_at, grace_ends_at")
      .eq("id", scope.invitationId)
      .maybeSingle();

    if (!invRow || (!invRow.is_legacy_root && invRow.status !== "published")) {
      return fail("Undangan tidak ditemukan.", 404);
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
    if (!effective.photoWall) {
      return fail("Add-on PhotoWall belum aktif untuk undangan ini.", 403);
    }
  }

  let query = db
    .from("photobooth_photos")
    .select(PHOTO_COLUMNS)
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(120);

  if (scope.invitationId) {
    query = query.eq("invitation_id", scope.invitationId);
  } else {
    query = query.is("invitation_id", null);
  }

  let { data, error } = await query;
  if (error?.code === "42703" && !scope.invitationId) {
    const fallback = await db
      .from("photobooth_photos")
      .select(PHOTO_COLUMNS)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(120);
    data = fallback.data;
    error = fallback.error;
  }
  if (error) {
    console.error("Error fetching approved photos:", error);
    return fail("Gagal memuat foto.", 500);
  }

  return NextResponse.json(
    { photos: data ?? [] },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

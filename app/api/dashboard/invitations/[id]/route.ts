import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import {
  archiveWorkspaceInvitation,
  duplicateWorkspaceInvitation,
  getUserInvitationDetail,
  publishInvitationDraft,
  restoreArchivedInvitation,
  revertInvitationDraftToRevision,
  saveInvitationDraft,
  updateInvitationSlug,
} from "@/src/modules/invitations/supabase-repository";
import { getInvitationEntitlements } from "@/src/modules/billing/supabase-billing";
import {
  checkCanPublish,
  isBillingEnforcementEnabled,
} from "@/src/modules/billing/entitlements";
import { evaluatePremiumPublishConflicts } from "@/src/modules/billing/premium-features";
import { validateInvitationDocument } from "@/src/modules/invitations/schema";
import { getWorkspaceTenantType } from "@/src/server/workspace-tenant";
import { isApprovedResellerTenantType } from "@/src/server/reseller-auth";
import { deriveResellerInvitationLifecycle } from "@/src/modules/reseller/point-helpers";

export const dynamic = "force-dynamic";

const patchSchema = z.union([
  z.object({
    document: z.unknown(),
    expectedDraftRevisionId: z.string().regex(UUID_RE).optional(),
    kind: z.enum(["autosave", "checkpoint"]).optional(),
  }),
  z.object({
    revertToRevisionNumber: z.number().int().min(1),
  }),
  z.object({
    slug: z.string().trim().min(2).max(81),
  }),
]);

const postSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("publish") }),
  z.object({ action: z.literal("archive") }),
  z.object({ action: z.literal("restore") }),
  z.object({
    action: z.literal("duplicate"),
    slug: z.string().trim().min(2).max(81).optional(),
    title: z.string().trim().min(1).max(120).optional(),
  }),
]);

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const detail = await getUserInvitationDetail(auth.ctx, id, auth.role);
  if (!detail.ok) return fail(detail.error, detail.status);

  return NextResponse.json(detail.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const rawBody = await readJson<unknown>(req);
  const parsed = patchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return fail("Permintaan simpan draft tidak valid.", 400);
  }

  if ("slug" in parsed.data) {
    const slugRes = await updateInvitationSlug(auth.ctx, id, parsed.data.slug);
    if (!slugRes.ok) {
      return fail(slugRes.error, slugRes.status);
    }
    revalidatePath(`/i/${slugRes.data.previousSlug}`);
    revalidatePath(`/i/${slugRes.data.slug}`);
    return NextResponse.json({ ok: true, ...slugRes.data });
  }

  const res =
    "revertToRevisionNumber" in parsed.data
      ? await revertInvitationDraftToRevision(auth.ctx, id, parsed.data.revertToRevisionNumber)
      : await saveInvitationDraft(auth.ctx, id, parsed.data.document, {
          expectedDraftRevisionId: parsed.data.expectedDraftRevisionId,
          kind: parsed.data.kind ?? "checkpoint",
        });

  if (!res.ok) {
    return NextResponse.json(
      { error: res.error, ...(res.details ? { details: res.details } : {}) },
      { status: res.status }
    );
  }

  return NextResponse.json({ ok: true, ...res.data });
}

export async function POST(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = postSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail("Aksi publikasi tidak valid.", 400);
  }

  if (parsed.data.action === "archive") {
    const archived = await archiveWorkspaceInvitation(auth.ctx, id);
    if (!archived.ok) return fail(archived.error, archived.status);
    return NextResponse.json({ ok: true, ...archived.data });
  }

  if (parsed.data.action === "restore") {
    const restored = await restoreArchivedInvitation(auth.ctx, id);
    if (!restored.ok) return fail(restored.error, restored.status);
    return NextResponse.json({ ok: true, ...restored.data });
  }

  if (parsed.data.action === "duplicate") {
    const dup = await duplicateWorkspaceInvitation(auth.ctx, id, {
      slug: parsed.data.slug,
      title: parsed.data.title,
    });
    if (!dup.ok) return fail(dup.error, dup.status);
    return NextResponse.json({ ok: true, invitation: dup.data }, { status: 201 });
  }

  const [{ data: invMeta }, tenantType] = await Promise.all([
    auth.ctx.supabase
      .from("invitations")
      .select("is_legacy_root, draft_revision_id, status, expires_at")
      .eq("id", id)
      .maybeSingle(),
    getWorkspaceTenantType(auth.ctx.supabase, auth.workspaceId),
  ]);

  const isApprovedReseller = isApprovedResellerTenantType(tenantType);
  if (isApprovedReseller && !invMeta?.is_legacy_root) {
    const lifecycle = deriveResellerInvitationLifecycle({
      status: invMeta?.status ?? "draft",
      isLegacyRoot: Boolean(invMeta?.is_legacy_root),
      expiresAt: invMeta?.expires_at ?? null,
    });

    if (lifecycle.state === "draft" || lifecycle.state === "expired") {
      return NextResponse.json(
        {
          error:
            "Gunakan 1 poin reseller untuk menerbitkan atau mengaktifkan ulang undangan selama 6 bulan.",
          code: "RESELLER_POINT_REQUIRED",
        },
        { status: 402 }
      );
    }

    if (lifecycle.state === "suspended" || lifecycle.state === "archived") {
      return fail(
        "Undangan sedang ditangguhkan atau diarsipkan sehingga tidak dapat diterbitkan.",
        409
      );
    }

    const res = await publishInvitationDraft(auth.ctx, id);
    if (!res.ok) return fail(res.error, res.status);

    revalidatePath(`/i/${res.data.slug}`);
    return NextResponse.json({ ok: true, ...res.data });
  }

  const entRes = await getInvitationEntitlements(auth.ctx.supabase, id, auth.workspaceId, {
    isLegacyRoot: Boolean(invMeta?.is_legacy_root),
  });

  if (isBillingEnforcementEnabled()) {
    const gate = checkCanPublish(entRes.effective, true);
    if (!gate.allowed) {
      return fail(gate.reason ?? "Paket aktif belum mendukung publikasi undangan.", 402);
    }
  }

  if (invMeta?.draft_revision_id) {
    const { data: revRow } = await auth.ctx.supabase
      .from("invitation_revisions")
      .select("document")
      .eq("id", invMeta.draft_revision_id)
      .eq("invitation_id", id)
      .maybeSingle();

    if (revRow?.document) {
      const validatedDraft = validateInvitationDocument(revRow.document);
      if (validatedDraft.ok) {
        const premiumEval = evaluatePremiumPublishConflicts(
          validatedDraft.document,
          entRes.effective
        );
        if (!premiumEval.allowed) {
          return NextResponse.json(
            {
              error: premiumEval.message,
              code: "PREMIUM_ENTITLEMENT_REQUIRED",
              conflicts: premiumEval.conflicts,
            },
            { status: 403 }
          );
        }
      }
    }
  }

  const res = await publishInvitationDraft(auth.ctx, id);
  if (!res.ok) return fail(res.error, res.status);

  revalidatePath(`/i/${res.data.slug}`);
  return NextResponse.json({ ok: true, ...res.data });
}

export async function DELETE(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner"]);
  if (auth.res || !auth.ctx) return auth.res;

  const archived = await archiveWorkspaceInvitation(auth.ctx, id);
  if (!archived.ok) return fail(archived.error, archived.status);

  return NextResponse.json({ ok: true, ...archived.data });
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import { requireApprovedResellerWorkspace } from "@/src/server/reseller-auth";
import {
  createInvitationEditLink,
  revokeInvitationEditLink,
} from "@/src/modules/reseller/supabase-reseller";

export const dynamic = "force-dynamic";

const LINK_RATE_RULE = {
  bucket: "business-edit-link-create",
  limit: 30,
  windowMs: 60 * 60 * 1000,
};

const createLinkSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  invitationId: z.string().regex(UUID_RE, "Pilih undangan tujuan."),
  label: z.string().trim().max(120).optional(),
  expiryMode: z.enum(["fixed", "event_plus_30"]).optional().default("fixed"),
  expiresInDays: z.number().int().min(1).max(90).optional().default(14),
  allowMedia: z.boolean().optional().default(false),
  scopes: z.array(z.string().trim().min(1).max(40)).min(1).max(16).optional(),
});

const revokeLinkSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  linkId: z.string().regex(UUID_RE),
});

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, LINK_RATE_RULE);
  if (limited) return limited;

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = createLinkSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan tautan tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId =
    parsed.data.workspaceId
      ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
      : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const access = await requireApprovedResellerWorkspace(auth.ctx, targetWsId, {
    allowedRoles: ["owner", "editor"],
    requireActive: true,
  });
  if (!access.ok) return fail(access.error, access.status);

  const requestedScopes =
    parsed.data.scopes && parsed.data.scopes.length > 0
      ? parsed.data.scopes
      : parsed.data.allowMedia
        ? ["content", "media"]
        : ["content"];

  const created = await createInvitationEditLink(auth.ctx, targetWsId, {
    invitationId: parsed.data.invitationId,
    label: parsed.data.label,
    expiryMode: parsed.data.expiryMode,
    expiresInDays: parsed.data.expiresInDays,
    scopes: requestedScopes,
  });

  if (!created.ok) return fail(created.error, created.status);

  return NextResponse.json(
    {
      ok: true,
      link: created.data.link,
      shareToken: created.data.shareToken,
      sharePath: `/share/edit/${created.data.shareToken}`,
    },
    {
      status: 201,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    }
  );
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = revokeLinkSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "ID tautan tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId =
    parsed.data.workspaceId
      ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
      : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const access = await requireApprovedResellerWorkspace(auth.ctx, targetWsId, {
    allowedRoles: ["owner", "editor"],
    requireActive: false,
  });
  if (!access.ok) return fail(access.error, access.status);

  const revoked = await revokeInvitationEditLink(auth.ctx, targetWsId, parsed.data.linkId);
  if (!revoked.ok) return fail(revoked.error, revoked.status);

  return NextResponse.json({ ok: true, ...revoked.data });
}

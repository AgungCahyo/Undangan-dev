import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  isApprovedResellerTenantType,
  requireApprovedResellerWorkspace,
} from "@/src/server/reseller-auth";
import { publishOrReactivateResellerInvitation } from "@/src/modules/reseller/points";

export const dynamic = "force-dynamic";

const PUBLISH_POINT_RATE = {
  bucket: "reseller-point-publish",
  limit: 30,
  windowMs: 60 * 60 * 1000,
};

const publishPointSchema = z.object({
  workspaceId: z.string().regex(UUID_RE, "Workspace ID tidak valid.").optional(),
  invitationId: z.string().regex(UUID_RE, "ID undangan tidak valid."),
  clientRequestId: z
    .string()
    .trim()
    .min(6, "Kunci idempotensi tidak valid.")
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, "Format kunci idempotensi tidak valid."),
});

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, PUBLISH_POINT_RATE);
  if (limited) return limited;

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = publishPointSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan publikasi poin tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId = parsed.data.workspaceId
    ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
    : (
        wsRes.data.find(
          (w) =>
            isApprovedResellerTenantType(w.tenantType ?? "personal") &&
            (w.role === "owner" || w.role === "editor")
        ) ?? wsRes.data.find((w) => w.role === "owner" || w.role === "editor")
      )?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 404);

  const access = await requireApprovedResellerWorkspace(auth.ctx, targetWsId, {
    allowedRoles: ["owner", "editor"],
    requireActive: true,
  });
  if (!access.ok) return fail(access.error, access.status);

  const res = await publishOrReactivateResellerInvitation(auth.ctx, {
    workspaceId: targetWsId,
    invitationId: parsed.data.invitationId,
    clientRequestId: parsed.data.clientRequestId,
  });

  if (!res.ok) return fail(res.error, res.status);

  revalidatePath(`/i/${res.data.slug}`);
  return NextResponse.json({ ok: true, ...res.data });
}

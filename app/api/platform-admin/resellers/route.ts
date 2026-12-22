import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requirePlatformAdmin } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import {
  adminReviewResellerApplication,
  adminSetResellerAccountStatus,
  listResellersAndApplicationsForAdmin,
} from "@/src/modules/reseller/applications";

export const dynamic = "force-dynamic";

const reviewSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("approve"),
    applicationId: z.string().regex(UUID_RE, "ID pengajuan tidak valid."),
  }),
  z.object({
    action: z.literal("reject"),
    applicationId: z.string().regex(UUID_RE, "ID pengajuan tidak valid."),
    reason: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("suspend"),
    workspaceId: z.string().regex(UUID_RE, "Workspace ID tidak valid."),
    reason: z.string().trim().max(300).optional(),
  }),
  z.object({
    action: z.literal("reactivate"),
    workspaceId: z.string().regex(UUID_RE, "Workspace ID tidak valid."),
    reason: z.string().trim().max(300).optional(),
  }),
]);

export async function GET() {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const data = await listResellersAndApplicationsForAdmin();
  return NextResponse.json(data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function PATCH(req: Request) {
  const auth = await requirePlatformAdmin();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = reviewSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan tidak valid.", 400);
  }

  const body = parsed.data;
  if (body.action === "approve" || body.action === "reject") {
    const res = await adminReviewResellerApplication(
      auth.ctx.user.id,
      body.applicationId,
      body.action,
      body.action === "reject" ? body.reason : undefined
    );
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json({ ok: true, application: res.data.application });
  }

  const nextStatus = body.action === "suspend" ? "suspended" : "active";
  const res = await adminSetResellerAccountStatus(
    auth.ctx.user.id,
    body.workspaceId,
    nextStatus,
    body.reason
  );
  if (!res.ok) return fail(res.error, res.status);
  return NextResponse.json({ ok: true, ...res.data });
}

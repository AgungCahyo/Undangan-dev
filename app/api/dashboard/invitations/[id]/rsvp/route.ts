import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { deleteInvitationRsvp, listInvitationRsvps } from "@/src/modules/guests/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

const deleteRsvpSchema = z.object({
  rsvpId: z.union([z.string().trim().min(1).max(80), z.number().int().positive()]),
});

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const result = await listInvitationRsvps(auth.ctx.supabase, id);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function DELETE(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = deleteRsvpSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) return fail("ID RSVP tidak valid.", 400);

  const result = await deleteInvitationRsvp(auth.ctx.supabase, id, parsed.data.rsvpId);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data });
}

import { NextResponse } from "next/server";
import { fail, readJson } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import {
  getInvitationGuestSettings,
  updateInvitationGuestSettings,
} from "@/src/modules/guests/service";
import {
  invitationGuestSettingsPatchSchema,
  UUID_RE,
} from "@/src/lib/validation/public-inputs";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const result = await getInvitationGuestSettings(auth.ctx.supabase, id);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = invitationGuestSettingsPatchSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Pengaturan tidak valid.", 400);
  }

  const result = await updateInvitationGuestSettings(auth.ctx.supabase, id, parsed.data);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

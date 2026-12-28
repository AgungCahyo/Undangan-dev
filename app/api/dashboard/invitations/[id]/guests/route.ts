import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import {
  guestDeleteSchema,
  guestLinkCreateItemSchema,
  guestLinkPatchSchema,
  UUID_RE,
} from "@/src/lib/validation/public-inputs";
import {
  createInvitationGuests,
  deleteInvitationGuests,
  listInvitationGuests,
  updateInvitationGuest,
} from "@/src/modules/guests/service";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

const createBatchSchema = z.object({
  guests: z.array(guestLinkCreateItemSchema).min(1, "Masukkan minimal satu tamu.").max(500),
  duplicateMode: z.enum(["skip", "allow_duplicate_name"]).optional().default("skip"),
});

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor", "moderator", "viewer"]);
  if (auth.res || !auth.ctx) return auth.res;

  const result = await listInvitationGuests(auth.ctx.supabase, id);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = createBatchSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data tamu tidak valid.", 400);
  }

  const result = await createInvitationGuests(auth.ctx.supabase, id, parsed.data.guests, {
    duplicateMode: parsed.data.duplicateMode,
  });
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data }, { status: 201 });
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = guestLinkPatchSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data pembaruan tamu tidak valid.", 400);
  }

  const result = await updateInvitationGuest(auth.ctx.supabase, id, parsed.data);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data });
}

export async function DELETE(req: Request, { params }: RouteContext) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail("ID undangan tidak valid.", 400);

  const auth = await requireWorkspaceRole(id, ["owner", "editor"]);
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = guestDeleteSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Pilih minimal satu tamu.", 400);
  }

  const result = await deleteInvitationGuests(auth.ctx.supabase, id, parsed.data);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json({ ok: true, ...result.data });
}

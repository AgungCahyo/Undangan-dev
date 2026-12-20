import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireWorkspaceRole } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import {
  getUserInvitationDetail,
  publishInvitationDraft,
  revertInvitationDraftToRevision,
  saveInvitationDraft,
} from "@/src/modules/invitations/supabase-repository";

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
]);

const postSchema = z.object({
  action: z.literal("publish"),
});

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

  const res = await publishInvitationDraft(auth.ctx, id);
  if (!res.ok) return fail(res.error, res.status);

  revalidatePath(`/i/${res.data.slug}`);
  return NextResponse.json({ ok: true, ...res.data });
}

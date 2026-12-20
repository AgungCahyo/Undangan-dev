import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { INVITATION_SLUG_RE, TEMPLATE_KEYS } from "@/src/modules/invitations/starter";
import {
  createWorkspaceInvitation,
  ensurePersonalWorkspaceForUser,
  listUserInvitations,
} from "@/src/modules/invitations/supabase-repository";
import { getWorkspaceEntitlements } from "@/src/modules/billing/supabase-billing";
import {
  checkCanCreateInvitation,
  isBillingEnforcementEnabled,
} from "@/src/modules/billing/entitlements";

export const dynamic = "force-dynamic";

const CREATE_RATE_RULE = {
  bucket: "dashboard-create-invitation",
  limit: 20,
  windowMs: 60 * 60 * 1000,
};

const createInvitationSchema = z.object({
  workspaceId: z.string().regex(UUID_RE, "Workspace ID tidak valid.").optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(INVITATION_SLUG_RE, "Slug harus 2–81 karakter (huruf kecil, angka, tanda hubung)."),
  title: z.string().trim().min(1, "Judul undangan wajib diisi.").max(120),
  starterKey: z.enum(TEMPLATE_KEYS).default("botanical-sage"),
  brideName: z.string().trim().max(40).optional(),
  groomName: z.string().trim().max(40).optional(),
  weddingDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export async function GET() {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const invRes = await listUserInvitations(auth.ctx.supabase);
  if (!invRes.ok) return fail(invRes.error, invRes.status);

  return NextResponse.json(
    {
      workspaces: wsRes.data,
      invitations: invRes.data,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, CREATE_RATE_RULE);
  if (limited) return limited;

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const rawBody = await readJson<unknown>(req);
  const parsed = createInvitationSchema.safeParse(rawBody);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data undangan tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWorkspaceId =
    parsed.data.workspaceId ??
    wsRes.data.find((w) => w.role === "owner" || w.role === "editor")?.id ??
    wsRes.data[0]?.id;

  if (!targetWorkspaceId) {
    return fail("Workspace aktif tidak ditemukan.", 400);
  }

  if (isBillingEnforcementEnabled()) {
    const [entRes, invListRes] = await Promise.all([
      getWorkspaceEntitlements(auth.ctx.supabase, targetWorkspaceId),
      listUserInvitations(auth.ctx.supabase),
    ]);
    const wsCount = invListRes.ok
      ? invListRes.data.filter((i) => i.workspaceId === targetWorkspaceId && i.status !== "archived")
          .length
      : 0;
    const gate = checkCanCreateInvitation(entRes.effective, wsCount, true);
    if (!gate.allowed) {
      return fail(gate.reason ?? "Batas undangan paket aktif tercapai.", 402);
    }
  }

  const created = await createWorkspaceInvitation(auth.ctx, {
    workspaceId: targetWorkspaceId,
    slug: parsed.data.slug,
    title: parsed.data.title,
    starterKey: parsed.data.starterKey,
    brideName: parsed.data.brideName,
    groomName: parsed.data.groomName,
    weddingDate: parsed.data.weddingDate,
  });

  if (!created.ok) {
    return fail(created.error, created.status);
  }

  return NextResponse.json({ invitation: created.data }, { status: 201 });
}

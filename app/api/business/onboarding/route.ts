import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  getResellerApplicationForWorkspace,
  submitResellerApplication,
  updateResellerBusinessProfile,
} from "@/src/modules/reseller/applications";

export const dynamic = "force-dynamic";

const APPLICATION_RATE_RULE = {
  bucket: "business-application",
  limit: 10,
  windowMs: 60 * 60 * 1000,
};

const businessProfileSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  businessName: z.string().trim().min(2, "Nama usaha wajib diisi (minimal 2 karakter).").max(120),
  city: z.string().trim().max(80).optional(),
  whatsapp: z.string().trim().max(30).optional(),
  email: z.string().trim().email("Format email usaha tidak valid.").or(z.literal("")).optional(),
  description: z.string().trim().max(500).optional(),
});

export async function GET(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const requested = new URL(req.url).searchParams.get("workspaceId");
  const targetWsId =
    requested && UUID_RE.test(requested)
      ? wsRes.data.find((w) => w.id === requested)?.id
      : wsRes.data.find((w) => w.role === "owner")?.id ?? wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 404);

  const result = await getResellerApplicationForWorkspace(auth.ctx, targetWsId);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, APPLICATION_RATE_RULE);
  if (limited) return limited;

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = businessProfileSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data pengajuan reseller tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId = parsed.data.workspaceId
    ? wsRes.data.find((w) => w.id === parsed.data.workspaceId && w.role === "owner")?.id
    : wsRes.data.find((w) => w.role === "owner")?.id;

  if (!targetWsId) {
    return fail("Hanya pemilik workspace yang dapat mengajukan akun reseller.", 403);
  }

  const result = await submitResellerApplication(auth.ctx, targetWsId, {
    businessName: parsed.data.businessName,
    city: parsed.data.city,
    whatsapp: parsed.data.whatsapp,
    email: parsed.data.email,
    description: parsed.data.description,
  });

  if (!result.ok) return fail(result.error, result.status);
  return NextResponse.json({ ok: true, application: result.data.application }, { status: 201 });
}

export async function PATCH(req: Request) {
  const limited = enforceRateLimit(req, APPLICATION_RATE_RULE);
  if (limited) return limited;

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = businessProfileSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data profil reseller tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId = parsed.data.workspaceId
    ? wsRes.data.find((w) => w.id === parsed.data.workspaceId && w.role === "owner")?.id
    : wsRes.data.find((w) => w.role === "owner")?.id;

  if (!targetWsId) {
    return fail("Hanya pemilik workspace yang dapat memperbarui profil reseller.", 403);
  }

  const result = await updateResellerBusinessProfile(auth.ctx, targetWsId, {
    businessName: parsed.data.businessName,
    city: parsed.data.city,
    whatsapp: parsed.data.whatsapp,
    email: parsed.data.email,
    description: parsed.data.description,
  });

  if (!result.ok) return fail(result.error, result.status);
  return NextResponse.json({ ok: true, ...result.data });
}

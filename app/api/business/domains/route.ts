import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  deleteWorkspaceDomain,
  getWorkspaceWhiteLabelData,
  registerWorkspaceDomain,
  verifyWorkspaceDomainDns,
} from "@/src/modules/whitelabel/supabase-whitelabel";

export const dynamic = "force-dynamic";

const registerSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  hostname: z.string().trim().min(3, "Masukkan nama domain yang valid.").max(253),
  kind: z.enum(["reseller", "white_label", "custom"]).default("white_label"),
});

const domainIdSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  domainId: z.string().regex(UUID_RE, "ID domain tidak valid."),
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
      : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 404);

  const result = await getWorkspaceWhiteLabelData(auth.ctx, targetWsId);
  if (!result.ok) return fail(result.error, result.status);

  return NextResponse.json(result.data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const limited = enforceRateLimit(
    req,
    { bucket: "business-domain-register", limit: 10, windowMs: 60_000 },
    auth.ctx.user.id
  );
  if (limited) return limited;

  const parsed = registerSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data domain tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId = parsed.data.workspaceId
    ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
    : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const created = await registerWorkspaceDomain(auth.ctx, targetWsId, {
    hostname: parsed.data.hostname,
    kind: parsed.data.kind,
  });
  if (!created.ok) return fail(created.error, created.status);

  return NextResponse.json(
    { ok: true, domain: created.data },
    { status: 201, headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function PATCH(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const limited = enforceRateLimit(
    req,
    { bucket: "business-domain-verify", limit: 12, windowMs: 60_000 },
    auth.ctx.user.id
  );
  if (limited) return limited;

  const parsed = domainIdSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan verifikasi tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId = parsed.data.workspaceId
    ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
    : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const verified = await verifyWorkspaceDomainDns(auth.ctx, targetWsId, parsed.data.domainId);
  if (!verified.ok) return fail(verified.error, verified.status);

  return NextResponse.json(
    { ok: true, domain: verified.data },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = domainIdSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan hapus domain tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId = parsed.data.workspaceId
    ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
    : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const deleted = await deleteWorkspaceDomain(auth.ctx, targetWsId, parsed.data.domainId);
  if (!deleted.ok) return fail(deleted.error, deleted.status);

  return NextResponse.json({ ok: true, ...deleted.data });
}

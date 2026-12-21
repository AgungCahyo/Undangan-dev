import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";
import { UUID_RE } from "@/src/lib/validation/public-inputs";
import { ensurePersonalWorkspaceForUser } from "@/src/modules/invitations/supabase-repository";
import {
  createResellerCustomer,
  deleteResellerCustomer,
  getResellerOverview,
  updateResellerCustomer,
} from "@/src/modules/reseller/supabase-reseller";

export const dynamic = "force-dynamic";

const createCustomerSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  fullName: z.string().trim().min(2, "Nama pelanggan wajib diisi.").max(120),
  partnerName: z.string().trim().max(120).optional(),
  email: z.string().trim().email("Format email tidak valid.").or(z.literal("")).optional(),
  phone: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(1000).optional(),
});

const patchCustomerSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  customerId: z.string().regex(UUID_RE),
  fullName: z.string().trim().min(2, "Nama pelanggan minimal 2 karakter.").max(120).optional(),
  partnerName: z.string().trim().max(120).nullable().optional(),
  email: z.string().trim().email("Format email tidak valid.").or(z.literal("")).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  notes: z.string().trim().max(1000).optional(),
});

const deleteCustomerSchema = z.object({
  workspaceId: z.string().regex(UUID_RE).optional(),
  customerId: z.string().regex(UUID_RE),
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

  const overview = await getResellerOverview(auth.ctx, targetWsId);
  if (!overview.ok) return fail(overview.error, overview.status);

  return NextResponse.json(
    { customers: overview.data.customers },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = createCustomerSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data pelanggan tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId =
    parsed.data.workspaceId
      ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
      : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const created = await createResellerCustomer(auth.ctx, targetWsId, {
    fullName: parsed.data.fullName,
    partnerName: parsed.data.partnerName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    notes: parsed.data.notes,
  });

  if (!created.ok) return fail(created.error, created.status);
  return NextResponse.json({ ok: true, customer: created.data }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = patchCustomerSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Perubahan data pelanggan tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId =
    parsed.data.workspaceId
      ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
      : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const updated = await updateResellerCustomer(auth.ctx, targetWsId, parsed.data.customerId, {
    fullName: parsed.data.fullName,
    partnerName: parsed.data.partnerName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    notes: parsed.data.notes,
  });

  if (!updated.ok) return fail(updated.error, updated.status);
  return NextResponse.json({ ok: true, customer: updated.data });
}

export async function DELETE(req: Request) {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const parsed = deleteCustomerSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Permintaan hapus pelanggan tidak valid.", 400);
  }

  const wsRes = await ensurePersonalWorkspaceForUser(auth.ctx);
  if (!wsRes.ok) return fail(wsRes.error, wsRes.status);

  const targetWsId =
    parsed.data.workspaceId
      ? wsRes.data.find((w) => w.id === parsed.data.workspaceId)?.id
      : wsRes.data[0]?.id;

  if (!targetWsId) return fail("Workspace aktif tidak ditemukan.", 403);

  const deleted = await deleteResellerCustomer(auth.ctx, targetWsId, parsed.data.customerId);
  if (!deleted.ok) return fail(deleted.error, deleted.status);
  return NextResponse.json({ ok: true, ...deleted.data });
}

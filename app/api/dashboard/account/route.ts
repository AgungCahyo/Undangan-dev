import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/src/server/auth";
import { serviceClient } from "@/src/server/db";
import { fail } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { isSameOriginRequest } from "@/src/server/origin";

export const dynamic = "force-dynamic";

const ACCOUNT_PATCH_SCHEMA = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Nama tampilan tidak boleh kosong.")
    .max(100, "Nama tampilan maksimal 100 karakter."),
  phone: z
    .string()
    .trim()
    .max(40, "Nomor WhatsApp maksimal 40 karakter.")
    .optional()
    .default(""),
  workspaceName: z
    .string()
    .trim()
    .min(1, "Nama ruang kerja tidak boleh kosong.")
    .max(120, "Nama ruang kerja maksimal 120 karakter.")
    .optional(),
});

const ACCOUNT_RATE_RULE = {
  bucket: "dashboard-account-patch",
  limit: 20,
  windowMs: 60 * 60 * 1000,
};

export async function PATCH(req: Request) {
  if (!isSameOriginRequest(req)) {
    return fail("Permintaan tidak diizinkan.", 403);
  }

  const limited = enforceRateLimit(req, ACCOUNT_RATE_RULE);
  if (limited) return limited;

  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  const body = await req.json().catch(() => null);
  const parsed = ACCOUNT_PATCH_SCHEMA.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data akun tidak valid.", 400);
  }

  const { displayName, phone, workspaceName } = parsed.data;
  const { user, supabase } = auth.ctx;
  const adminDb = serviceClient();

  if (adminDb) {
    const { error: profileErr } = await adminDb
      .from("profiles")
      .update({
        full_name: displayName,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (profileErr) {
      return fail("Gagal memperbarui profil akun.", 500);
    }

    if (workspaceName) {
      await adminDb
        .from("workspaces")
        .update({
          name: workspaceName,
          updated_at: new Date().toISOString(),
        })
        .eq("owner_id", user.id)
        .eq("tenant_type", "personal");
    }
  } else {
    const { error: profileErr } = await supabase
      .from("profiles")
      .update({
        full_name: displayName,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (profileErr) {
      return fail("Gagal memperbarui profil akun.", 500);
    }
  }

  await supabase.auth
    .updateUser({
      data: {
        full_name: displayName,
        phone,
      },
    })
    .catch(() => undefined);

  return NextResponse.json(
    {
      ok: true,
      account: {
        displayName,
        email: user.email ?? "",
        phone,
        workspaceName: workspaceName ?? displayName,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

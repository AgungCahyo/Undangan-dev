import { NextResponse } from "next/server";
import { fail, readJson } from "@/src/server/http";
import { serviceClient } from "@/src/server/db";
import { enforceRateLimit } from "@/src/server/rate-limit";
import { wishInputSchema } from "@/src/lib/validation/public-inputs";
import type { WishStatus } from "@/src/types/moderation";

/**
 * Server-side guest wish submission.
 * Always derives `status` and `is_pinned` on the server (ignores any
 * client-supplied moderation fields) and enforces length limits + rate limit.
 */
export const dynamic = "force-dynamic";

const WISH_RATE_RULE = {
  bucket: "public-wish",
  limit: 5,
  windowMs: 10 * 60 * 1000,
};

// Matches existing behavior in src/lib/wishes-service.ts; moves decision server-side.
const WISH_APPROVAL_REQUIRED = false;

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, WISH_RATE_RULE);
  if (limited) return limited;

  const db = serviceClient();
  if (!db) return fail("Fitur ucapan belum aktif. Silakan hubungi pengelola undangan.", 500);

  const parsed = wishInputSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data ucapan tidak valid.", 400);
  }

  const status: WishStatus = WISH_APPROVAL_REQUIRED ? "pending" : "approved";
  const { data, error } = await db
    .from("wishes")
    .insert({
      name: parsed.data.name,
      message: parsed.data.message,
      status,
      is_pinned: false,
    })
    .select("id, name, message, created_at, status, is_pinned");

  if (error) {
    console.error("Error saving wish:", error);
    return fail("Gagal menyimpan ucapan. Silakan coba lagi.", 500);
  }
  if (!data?.length) {
    return fail("Ucapan gagal dimuat kembali.", 500);
  }

  return NextResponse.json({ success: true, data: data[0] }, { status: 201 });
}

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";
import { fail } from "@/src/server/http";
import { isSameOriginRequest } from "@/src/server/origin";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) {
    return fail("Permintaan tidak diizinkan.", 403);
  }

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return fail("Gagal mengakhiri sesi. Silakan coba kembali.", 500);
    }
  }

  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

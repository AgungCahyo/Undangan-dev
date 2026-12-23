import { fail } from "@/src/server/http";
import { requireUser } from "@/src/server/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const auth = await requireUser();
  if (auth.res || !auth.ctx) return auth.res;

  return fail(
    "Model biaya Basic/Premium telah digantikan oleh Sistem Poin Reseller (1 poin per publikasi atau aktivasi ulang 6 bulan). Gunakan alur publikasi poin terbaru.",
    410
  );
}

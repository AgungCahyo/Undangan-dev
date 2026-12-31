import { BRAND_META_SUFFIX } from "@/src/config/brand";
import { BRAND_OG_SIZE, renderBrandOg } from "@/src/lib/og/brand-og";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = BRAND_META_SUFFIX;
export const size = BRAND_OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return renderBrandOg();
}

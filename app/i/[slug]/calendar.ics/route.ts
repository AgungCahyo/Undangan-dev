import { notFound } from "next/navigation";
import { buildICSContent, getDocumentCalendarEvents } from "@/src/lib/calendar";
import { resolvePublishedInvitationBySlug } from "@/src/modules/invitations/public-loader";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const resolved = await resolvePublishedInvitationBySlug(slug);
  if (!resolved) {
    notFound();
  }

  const events = getDocumentCalendarEvents(resolved.document);
  const ics = buildICSContent(events);
  const safeFilename = resolved.slug.replace(/[^a-z0-9-]/gi, "-");

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="undangan-${safeFilename}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}

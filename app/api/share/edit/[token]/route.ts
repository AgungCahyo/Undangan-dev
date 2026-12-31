import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, readJson } from "@/src/server/http";
import { enforceRateLimit } from "@/src/server/rate-limit";
import {
  resolveInvitationByEditToken,
  saveContentDraftViaEditToken,
} from "@/src/modules/reseller/supabase-reseller";

export const dynamic = "force-dynamic";

const READ_RATE_RULE = {
  bucket: "share-edit-read",
  limit: 40,
  windowMs: 10 * 60 * 1000,
};

const WRITE_RATE_RULE = {
  bucket: "share-edit-write",
  limit: 20,
  windowMs: 10 * 60 * 1000,
};

const NO_INDEX_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

const eventPatchSchema = z.object({
  id: z.string().trim().min(1).max(64),
  title: z.string().trim().max(120).optional(),
  dateISO: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal acara harus YYYY-MM-DD.")
    .optional(),
  timeText: z.string().trim().max(60).optional(),
  venue: z.string().trim().max(160).optional(),
  address: z.string().trim().max(400).optional(),
});

const contentPatchSchema = z.object({
  expectedRevisionNumber: z.number().int().positive().optional(),
  brideFullName: z.string().trim().max(80).optional(),
  brideShortName: z.string().trim().max(40).optional(),
  brideParents: z.array(z.string().trim().max(120)).max(2).optional(),
  groomFullName: z.string().trim().max(80).optional(),
  groomShortName: z.string().trim().max(40).optional(),
  groomParents: z.array(z.string().trim().max(120)).max(2).optional(),
  weddingDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.")
    .optional(),
  openingQuote: z.string().trim().max(500).optional(),
  closingMessage: z.string().trim().max(400).optional(),
  events: z.array(eventPatchSchema).max(6).optional(),
});

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, READ_RATE_RULE);
  if (limited) return limited;

  const { token } = await params;
  const resolved = await resolveInvitationByEditToken(token);
  if (!resolved.ok) return fail(resolved.error, resolved.status);

  const doc = resolved.data.document;
  const quoteSec = doc.sections.find((s) => s.type === "quote");
  const closingSec = doc.sections.find((s) => s.type === "closing");
  const eventsSec = doc.sections.find((s) => s.type === "events");

  return NextResponse.json(
    {
      title: resolved.data.title,
      slug: resolved.data.slug,
      status: resolved.data.invitationStatus,
      expiryMode: resolved.data.expiryMode,
      expiresAt: resolved.data.expiresAt,
      submittedAt: resolved.data.submittedAt,
      revisionNumber: resolved.data.revisionNumber,
      scopes: resolved.data.scopes,
      photoWallEntitled: resolved.data.photoWallEntitled,
      photoBoothEntitled: resolved.data.photoBoothEntitled,
      branding: resolved.data.branding,
      fields: {
        brideFullName: doc.couple.bride.fullName,
        brideShortName: doc.couple.bride.shortName,
        brideParents: doc.couple.bride.parents.slice(0, 2),
        groomFullName: doc.couple.groom.fullName,
        groomShortName: doc.couple.groom.shortName,
        groomParents: doc.couple.groom.parents.slice(0, 2),
        weddingDate: doc.wedding.date,
        openingQuote:
          quoteSec && quoteSec.type === "quote" ? String(quoteSec.props.text ?? "") : "",
        closingMessage:
          closingSec && closingSec.type === "closing" ? String(closingSec.props.message ?? "") : "",
        events:
          eventsSec && eventsSec.type === "events"
            ? eventsSec.props.items.map((item) => ({
                id: item.id,
                title: item.title,
                dateISO: item.dateISO,
                timeText: item.times[0]?.value ?? "",
                venue: item.venue,
                address: item.address,
              }))
            : [],
      },
    },
    { headers: NO_INDEX_HEADERS }
  );
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const limited = enforceRateLimit(req, WRITE_RATE_RULE);
  if (limited) return limited;

  const { token } = await params;
  const parsed = contentPatchSchema.safeParse(await readJson<unknown>(req));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "Data yang dikirim tidak valid.", 400);
  }

  const saved = await saveContentDraftViaEditToken(token, parsed.data);
  if (!saved.ok) return fail(saved.error, saved.status);

  return NextResponse.json({ ok: true, ...saved.data }, { headers: NO_INDEX_HEADERS });
}

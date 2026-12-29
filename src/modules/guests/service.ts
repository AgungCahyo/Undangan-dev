import "server-only";

import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeGuestAttendanceSummary,
  fetchAllRowsPaged,
  normalizeGuestNameKey,
} from "@/src/lib/guest-management";
import { normalizeIdPhone } from "@/src/lib/phone";
import { allocateUniqueGuestSlug } from "./slug";
import { DEFAULT_INVITATION_MESSAGE_TEMPLATE } from "./message-template";
import {
  normalizeRsvpSettings,
  normalizeShareState,
  type GuestShareState,
  type InvitationGuestListMeta,
  type InvitationGuestListPayload,
  type InvitationGuestSettingsPayload,
  type InvitationLinkAvailability,
  type InvitationRsvpSettings,
  type UnifiedGuestRow,
  type UnifiedRsvpRow,
  type UnifiedRsvpStats,
} from "./types";

export type GuestServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string };

function isMissingColumnError(
  err: { code?: string; message?: string } | null | undefined,
  pattern?: string
): boolean {
  if (!err) return false;
  const msg = String(err.message ?? "");
  if (err.code === "42703" || err.code === "PGRST204") {
    return pattern ? new RegExp(pattern, "i").test(msg) : true;
  }
  return pattern ? new RegExp(pattern, "i").test(msg) && /column|schema/i.test(msg) : false;
}

function resolveAvailability(row: {
  status?: unknown;
  expires_at?: unknown;
}): InvitationLinkAvailability {
  const status = String(row.status ?? "draft");
  if (status === "suspended") return "suspended";
  if (status !== "published") return "draft";
  const expiresAt = typeof row.expires_at === "string" ? Date.parse(row.expires_at) : NaN;
  if (!Number.isNaN(expiresAt) && Date.now() >= expiresAt) return "expired";
  return "published";
}

function extractCoupleDisplayFromDoc(
  rawDoc: unknown,
  fallbackTitle: string
): { coupleDisplay: string; eventDateDisplay: string; rsvpDeadlineNote: string } {
  const defaultOut = {
    coupleDisplay: fallbackTitle || "Kedua Mempelai",
    eventDateDisplay: "",
    rsvpDeadlineNote: "",
  };
  if (!rawDoc || typeof rawDoc !== "object" || Array.isArray(rawDoc)) return defaultOut;
  const doc = rawDoc as Record<string, unknown>;
  const couple = doc.couple as Record<string, unknown> | undefined;
  const bride = (couple?.bride as Record<string, unknown> | undefined)?.shortName;
  const groom = (couple?.groom as Record<string, unknown> | undefined)?.shortName;
  const coupleDisplay =
    typeof bride === "string" && bride.trim() && typeof groom === "string" && groom.trim()
      ? `${bride.trim()} & ${groom.trim()}`
      : defaultOut.coupleDisplay;

  const wedding = doc.wedding as Record<string, unknown> | undefined;
  let eventDateDisplay = "";
  if (typeof wedding?.date === "string" && /^\d{4}-\d{2}-\d{2}/.test(wedding.date)) {
    const parsed = new Date(wedding.date);
    if (!Number.isNaN(parsed.getTime())) {
      eventDateDisplay = parsed.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
  }

  let rsvpDeadlineNote = "";
  const sections = Array.isArray(doc.sections) ? doc.sections : [];
  for (const s of sections) {
    if (s && typeof s === "object" && (s as Record<string, unknown>).type === "rsvp") {
      const props = (s as Record<string, unknown>).props as Record<string, unknown> | undefined;
      if (typeof props?.deadlineNote === "string" && props.deadlineNote.trim()) {
        rsvpDeadlineNote = props.deadlineNote.trim();
        break;
      }
    }
  }

  return { coupleDisplay, eventDateDisplay, rsvpDeadlineNote };
}

function toLegacyGuestCategoryColumn(groupLabel: string | null | undefined): "kudus" | "wonogiri" {
  return groupLabel?.trim().toLowerCase() === "wonogiri" ? "wonogiri" : "kudus";
}

function stripColumnsFromRows(
  rows: Array<Record<string, unknown>>,
  columns: readonly string[]
): Array<Record<string, unknown>> {
  const dropSet = new Set(columns);
  return rows.map((row) => {
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(row)) {
      if (!dropSet.has(k)) next[k] = v;
    }
    return next;
  });
}

function mapGuestRow(raw: Record<string, unknown>): UnifiedGuestRow {
  const views = Number(raw.view_count ?? raw.views ?? 0);
  const hasCategoryKey = "category_key" in raw;
  const resolvedCategory = hasCategoryKey
    ? typeof raw.category_key === "string" && raw.category_key.trim()
      ? raw.category_key.trim()
      : typeof raw.category === "string" &&
          raw.category.trim() &&
          raw.category.trim() !== "kudus"
        ? raw.category.trim()
        : null
    : typeof raw.category === "string" && raw.category.trim()
      ? raw.category.trim()
      : null;

  return {
    id: (raw.id ?? raw.slug) as string | number,
    slug: String(raw.slug ?? ""),
    name: String(raw.name ?? ""),
    phone: typeof raw.phone === "string" && raw.phone.trim() ? raw.phone.trim() : null,
    relation: typeof raw.relation === "string" && raw.relation.trim() ? raw.relation.trim() : null,
    personal_note:
      typeof raw.personal_note === "string" && raw.personal_note.trim()
        ? raw.personal_note.trim()
        : null,
    is_featured: Boolean(raw.is_featured),
    category: resolvedCategory,
    side: raw.side === "groom" || raw.side === "bride" ? raw.side : null,
    companion_allowance:
      raw.companion_allowance !== null &&
      raw.companion_allowance !== undefined &&
      Number.isInteger(Number(raw.companion_allowance))
        ? Number(raw.companion_allowance)
        : null,
    share_state: normalizeShareState(raw.share_state),
    copied_at: typeof raw.copied_at === "string" ? raw.copied_at : null,
    shared_at: typeof raw.shared_at === "string" ? raw.shared_at : null,
    attended_at: typeof raw.attended_at === "string" ? raw.attended_at : null,
    views: Number.isFinite(views) && views > 0 ? views : 0,
    first_viewed_at: typeof raw.first_viewed_at === "string" ? raw.first_viewed_at : null,
    last_viewed_at: typeof raw.last_viewed_at === "string" ? raw.last_viewed_at : null,
    access_token: typeof raw.access_token === "string" ? raw.access_token : null,
    qr_token: typeof raw.qr_token === "string" ? raw.qr_token : null,
    created_at: typeof raw.created_at === "string" ? raw.created_at : new Date().toISOString(),
    updated_at: typeof raw.updated_at === "string" ? raw.updated_at : null,
  };
}

export async function getInvitationGuestMeta(
  db: SupabaseClient,
  invitationId: string,
  schemaSupportsExtended: boolean
): Promise<InvitationGuestListMeta | null> {
  const { data: inv, error } = await db
    .from("invitations")
    .select("id, slug, title, status, expires_at, published_revision_id, draft_revision_id")
    .eq("id", invitationId)
    .maybeSingle();
  if (error || !inv) return null;

  let coupleDisplay = String(inv.title ?? "Kedua Mempelai");
  let eventDateDisplay = "";
  const revId = (inv.published_revision_id ?? inv.draft_revision_id) as string | null;
  if (revId) {
    const { data: rev } = await db
      .from("invitation_revisions")
      .select("document")
      .eq("id", revId)
      .eq("invitation_id", invitationId)
      .maybeSingle();
    if (rev?.document) {
      const info = extractCoupleDisplayFromDoc(rev.document, coupleDisplay);
      coupleDisplay = info.coupleDisplay;
      eventDateDisplay = info.eventDateDisplay;
    }
  }

  return {
    invitationId: String(inv.id),
    invitationSlug: String(inv.slug ?? ""),
    invitationTitle: String(inv.title ?? ""),
    coupleDisplay,
    eventDateDisplay,
    linkAvailability: resolveAvailability(inv as Record<string, unknown>),
    schemaSupportsExtended,
  };
}

export async function listInvitationGuests(
  db: SupabaseClient,
  invitationId: string,
  options?: { includeRsvp?: boolean; includeMeta?: boolean }
): Promise<GuestServiceResult<InvitationGuestListPayload>> {
  const includeRsvp = options?.includeRsvp ?? true;
  const includeMeta = options?.includeMeta ?? true;
  let schemaSupportsExtended = true;

  const fullCols =
    "id, slug, name, phone, view_count, first_viewed_at, last_viewed_at, created_at, updated_at, relation, personal_note, is_featured, category, category_key, side, companion_allowance, share_state, copied_at, shared_at, attended_at, access_token, qr_token";
  const fullColsNoCatKey =
    "id, slug, name, phone, view_count, first_viewed_at, last_viewed_at, created_at, updated_at, relation, personal_note, is_featured, category, side, companion_allowance, share_state, copied_at, shared_at, attended_at, access_token, qr_token";
  const midCols =
    "id, slug, name, view_count, first_viewed_at, last_viewed_at, created_at, relation, personal_note, is_featured, category, category_key, side, access_token, qr_token";
  const midColsNoCatKey =
    "id, slug, name, view_count, first_viewed_at, last_viewed_at, created_at, relation, personal_note, is_featured, category, side, access_token, qr_token";
  const legacyCols =
    "id, slug, name, views, first_viewed_at, last_viewed_at, created_at, relation, personal_note, is_featured, category, side, access_token, qr_token";

  const fetchGuestCols = (cols: string) =>
    fetchAllRowsPaged<Record<string, unknown>>(async (from, to) => {
      const r = await db
        .from("guest_links")
        .select(cols)
        .eq("invitation_id", invitationId)
        .order("created_at", { ascending: false })
        .range(from, to);
      return { data: (r.data as Record<string, unknown>[] | null) ?? null, error: r.error };
    });

  let res = await fetchGuestCols(fullCols);

  if (res.error && isMissingColumnError(res.error, "category_key")) {
    res = await fetchGuestCols(fullColsNoCatKey);
  }

  if (
    res.error &&
    isMissingColumnError(res.error, "phone|companion_allowance|share_state|copied_at|shared_at|attended_at|updated_at")
  ) {
    schemaSupportsExtended = false;
    res = await fetchGuestCols(midCols);
    if (res.error && isMissingColumnError(res.error, "category_key")) {
      res = await fetchGuestCols(midColsNoCatKey);
    }
  }

  if (res.error && isMissingColumnError(res.error, "view_count")) {
    schemaSupportsExtended = false;
    res = await fetchGuestCols(legacyCols);
  }

  if (res.error) {
    console.error("[guests/list] Failed to load guest_links", {
      invitationId,
      code: res.error.code,
      message: res.error.message,
    });
    return { ok: false, status: 500, error: "Gagal memuat daftar tamu." };
  }

  const links = res.data.map(mapGuestRow);
  const shareSummary = { notShared: 0, copied: 0, markedShared: 0, attended: 0 };
  for (const g of links) {
    if (g.share_state === "copied") shareSummary.copied++;
    else if (g.share_state === "marked_shared") shareSummary.markedShared++;
    else shareSummary.notShared++;
    if (g.attended_at) shareSummary.attended++;
  }

  let rsvpRows: Array<{
    id: number | string;
    guest_link_id?: string | number | null;
    name: string;
    attendance: string;
    guest_count: number | null;
    message?: string | null;
    created_at: string;
  }> = [];

  if (includeRsvp) {
    let rsvpRes = await fetchAllRowsPaged<Record<string, unknown>>(async (from, to) => {
      const r = await db
        .from("rsvp_guests")
        .select("id, guest_link_id, name, attendance, guest_count, message, created_at")
        .eq("invitation_id", invitationId)
        .order("created_at", { ascending: false })
        .range(from, to);
      return { data: (r.data as Record<string, unknown>[] | null) ?? null, error: r.error };
    });
    if (rsvpRes.error && isMissingColumnError(rsvpRes.error, "guest_link_id")) {
      rsvpRes = await fetchAllRowsPaged<Record<string, unknown>>(async (from, to) => {
        const r = await db
          .from("rsvp_guests")
          .select("id, name, attendance, guest_count, message, created_at")
          .eq("invitation_id", invitationId)
          .order("created_at", { ascending: false })
          .range(from, to);
        return { data: (r.data as Record<string, unknown>[] | null) ?? null, error: r.error };
      });
    }
    if (!rsvpRes.error) {
      rsvpRows = rsvpRes.data as typeof rsvpRows;
    }
  }

  const { rsvpBySlug, summary } = computeGuestAttendanceSummary(links, rsvpRows);
  if (!includeRsvp) {
    for (const key of Object.keys(rsvpBySlug)) {
      rsvpBySlug[key] = {
        status: "unconfirmed",
        guestCount: 0,
        rsvpId: "",
        message: null,
        respondedAt: "",
      };
    }
    summary.attending = 0;
    summary.notAttending = 0;
    summary.totalAttendingPeople = 0;
    summary.walkInResponses = 0;
    summary.unconfirmed = links.length;
  }

  const meta = includeMeta
    ? await getInvitationGuestMeta(db, invitationId, schemaSupportsExtended)
    : null;

  return {
    ok: true,
    data: {
      links,
      rsvpBySlug,
      summary,
      shareSummary,
      ...(meta ? { meta } : {}),
    },
  };
}

export interface CreateGuestInputItem {
  name: string;
  slug?: string;
  phone?: string | null;
  category?: string | null;
  side?: "groom" | "bride" | null;
  relation?: string | null;
  personal_note?: string | null;
  companion_allowance?: number | null;
  is_featured?: boolean;
}

export async function createInvitationGuests(
  db: SupabaseClient,
  invitationId: string,
  items: CreateGuestInputItem[],
  options?: { duplicateMode?: "skip" | "allow_duplicate_name" }
): Promise<
  GuestServiceResult<{
    created: number;
    skipped: number;
    guests: Array<{ id?: string | number; slug: string; name: string }>;
  }>
> {
  const duplicateMode = options?.duplicateMode ?? "skip";

  const existingRes = await fetchAllRowsPaged<{ id: string | number; slug: string; name: string }>(
    async (from, to) => {
      const r = await db
        .from("guest_links")
        .select("id, slug, name")
        .eq("invitation_id", invitationId)
        .range(from, to);
      return {
        data: (r.data as Array<{ id: string | number; slug: string; name: string }> | null) ?? null,
        error: r.error,
      };
    }
  );
  if (existingRes.error) {
    return { ok: false, status: 500, error: "Gagal memeriksa daftar tamu yang ada." };
  }

  const existingSlugs = new Set(existingRes.data.map((r) => r.slug));
  const existingNames = new Set(existingRes.data.map((r) => normalizeGuestNameKey(r.name)).filter(Boolean));
  const seenInBatch = new Set<string>();

  const rowsToInsertExtended: Array<Record<string, unknown>> = [];
  const rowsToInsertBase: Array<Record<string, unknown>> = [];
  let skipped = 0;

  for (const item of items) {
    const cleanName = item.name.replace(/\s+/g, " ").trim();
    if (!cleanName) continue;
    const nameKey = normalizeGuestNameKey(cleanName);

    if (duplicateMode === "skip" && (existingNames.has(nameKey) || seenInBatch.has(nameKey))) {
      skipped++;
      continue;
    }
    seenInBatch.add(nameKey);

    const slug = allocateUniqueGuestSlug(cleanName, existingSlugs, item.slug);
    const accessToken = randomBytes(8).toString("hex");
    const normalizedPhone = item.phone ? normalizeIdPhone(item.phone) : null;
    const cleanGroup = item.category?.trim() || null;

    const baseRow: Record<string, unknown> = {
      invitation_id: invitationId,
      slug,
      name: cleanName,
      access_token: accessToken,
      relation: item.relation?.trim() || null,
      personal_note: item.personal_note?.trim() || null,
      category: toLegacyGuestCategoryColumn(cleanGroup),
      category_key: cleanGroup,
      side: item.side ?? null,
      is_featured: Boolean(item.is_featured),
    };

    rowsToInsertBase.push(baseRow);
    rowsToInsertExtended.push({
      ...baseRow,
      phone: normalizedPhone,
      companion_allowance: item.companion_allowance ?? null,
      share_state: "not_shared",
    });
  }

  if (rowsToInsertBase.length === 0) {
    return { ok: true, data: { created: 0, skipped, guests: [] } };
  }

  let candidateRows = rowsToInsertExtended;
  let insertRes = await db
    .from("guest_links")
    .insert(candidateRows)
    .select("id, slug, name");

  if (
    insertRes.error &&
    isMissingColumnError(insertRes.error, "phone|companion_allowance|share_state")
  ) {
    candidateRows = stripColumnsFromRows(candidateRows, [
      "phone",
      "companion_allowance",
      "share_state",
    ]);
    insertRes = await db
      .from("guest_links")
      .insert(candidateRows)
      .select("id, slug, name");
  }

  if (insertRes.error && isMissingColumnError(insertRes.error, "category_key")) {
    candidateRows = stripColumnsFromRows(candidateRows, ["category_key"]);
    insertRes = await db
      .from("guest_links")
      .insert(candidateRows)
      .select("id, slug, name");
  }

  if (
    insertRes.error &&
    insertRes.error.code === "23505" &&
    /slug/i.test(String(insertRes.error.message ?? ""))
  ) {
    const disambiguatedRows = candidateRows.map((row) => {
      const suffix = `-${randomBytes(2).toString("hex")}`;
      const base = String(row.slug ?? "tamu")
        .slice(0, 200 - suffix.length)
        .replace(/%[0-9a-fA-F]?$/, "");
      return {
        ...row,
        slug: `${base || "tamu"}${suffix}`,
      };
    });
    insertRes = await db
      .from("guest_links")
      .insert(disambiguatedRows)
      .select("id, slug, name");
  }

  if (insertRes.error) {
    console.error("[guests/create] Failed to insert guest_links", {
      invitationId,
      code: insertRes.error.code,
      message: insertRes.error.message,
      details: insertRes.error.details,
    });
    if (insertRes.error.code === "42501") {
      return {
        ok: false,
        status: 403,
        error: "Anda tidak memiliki izin menambahkan tamu ke undangan ini.",
      };
    }
    if (insertRes.error.code === "23505") {
      return {
        ok: false,
        status: 409,
        error: "Nama atau tautan tamu bentrok dengan data yang sudah ada. Silakan coba lagi.",
      };
    }
    if (insertRes.error.code === "23502" || insertRes.error.code === "23514") {
      return {
        ok: false,
        status: 400,
        error: "Data tamu tidak memenuhi format database yang berlaku.",
      };
    }
    return { ok: false, status: 500, error: "Gagal menambahkan daftar tamu." };
  }

  const inserted = (insertRes.data ?? []) as Array<{ id?: string | number; slug: string; name: string }>;
  return {
    ok: true,
    data: { created: inserted.length, skipped, guests: inserted },
  };
}

export async function updateInvitationGuest(
  db: SupabaseClient,
  invitationId: string,
  input: {
    id?: string | number;
    slug?: string;
    name?: string;
    phone?: string | null;
    relation?: string | null;
    personal_note?: string | null;
    is_featured?: boolean;
    category?: string | null;
    side?: "groom" | "bride" | null;
    companion_allowance?: number | null;
    share_state?: GuestShareState;
    attended?: boolean;
  }
): Promise<GuestServiceResult<{ updated: boolean }>> {
  const patch: Record<string, unknown> = {};
  if (input.name !== undefined) patch.name = input.name.replace(/\s+/g, " ").trim();
  if (input.relation !== undefined) patch.relation = input.relation ? input.relation.trim() : null;
  if (input.personal_note !== undefined) patch.personal_note = input.personal_note ? input.personal_note.trim() : null;
  if (input.is_featured !== undefined) patch.is_featured = input.is_featured;
  if (input.category !== undefined) {
    const cleanGroup = input.category ? input.category.trim() || null : null;
    patch.category_key = cleanGroup;
    patch.category = toLegacyGuestCategoryColumn(cleanGroup);
  }
  if (input.side !== undefined) patch.side = input.side;
  if (input.phone !== undefined) {
    if (!input.phone || !input.phone.trim()) {
      patch.phone = null;
    } else {
      const normalized = normalizeIdPhone(input.phone);
      if (!normalized) {
        return { ok: false, status: 400, error: "Format nomor WhatsApp tidak valid." };
      }
      patch.phone = normalized;
    }
  }
  if (input.companion_allowance !== undefined) patch.companion_allowance = input.companion_allowance;
  const nowIso = new Date().toISOString();
  if (input.share_state !== undefined) {
    patch.share_state = input.share_state;
    if (input.share_state === "copied") patch.copied_at = nowIso;
    if (input.share_state === "marked_shared") patch.shared_at = nowIso;
    if (input.share_state === "not_shared") {
      patch.copied_at = null;
      patch.shared_at = null;
    }
  }
  if (input.attended !== undefined) {
    patch.attended_at = input.attended ? nowIso : null;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: true, data: { updated: false } };
  }

  const runUpdate = async (body: Record<string, unknown>) => {
    let q = db.from("guest_links").update(body).eq("invitation_id", invitationId);
    if (input.id !== undefined) q = q.eq("id", input.id);
    else if (input.slug) q = q.eq("slug", input.slug);
    return q.select("id");
  };

  const currentPatch = { ...patch };
  let res = await runUpdate(currentPatch);
  if (
    res.error &&
    isMissingColumnError(res.error, "phone|companion_allowance|share_state|copied_at|shared_at|attended_at|updated_at")
  ) {
    for (const col of ["phone", "companion_allowance", "share_state", "copied_at", "shared_at", "attended_at"]) {
      delete currentPatch[col];
    }
    if (Object.keys(currentPatch).length === 0) {
      return {
        ok: false,
        status: 409,
        error: "Fitur ini membutuhkan pembaruan skema database (migrasi 047).",
      };
    }
    res = await runUpdate(currentPatch);
  }

  if (res.error && isMissingColumnError(res.error, "category_key")) {
    delete currentPatch.category_key;
    if (Object.keys(currentPatch).length === 0) {
      return { ok: true, data: { updated: false } };
    }
    res = await runUpdate(currentPatch);
  }

  if (res.error) {
    console.error("[guests/update] Failed to update guest_links", {
      invitationId,
      code: res.error.code,
      message: res.error.message,
    });
    return { ok: false, status: 500, error: "Gagal memperbarui data tamu." };
  }
  if (!res.data || res.data.length === 0) {
    return { ok: false, status: 404, error: "Data tamu tidak ditemukan." };
  }
  return { ok: true, data: { updated: true } };
}

export async function deleteInvitationGuests(
  db: SupabaseClient,
  invitationId: string,
  target: {
    id?: string | number;
    ids?: Array<string | number>;
    slug?: string;
    slugs?: string[];
  }
): Promise<GuestServiceResult<{ deleted: number }>> {
  const idList = [
    ...(target.id !== undefined ? [target.id] : []),
    ...(target.ids ?? []),
  ];
  const slugList = [
    ...(target.slug ? [target.slug] : []),
    ...(target.slugs ?? []),
  ];

  let q = db.from("guest_links").delete().eq("invitation_id", invitationId);
  if (idList.length > 0) q = q.in("id", idList);
  else if (slugList.length > 0) q = q.in("slug", slugList);
  else return { ok: false, status: 400, error: "Pilih minimal satu tamu." };

  const { data, error } = await q.select("id");
  if (error) return { ok: false, status: 500, error: "Gagal menghapus tamu." };
  return { ok: true, data: { deleted: data?.length ?? 0 } };
}

export async function listInvitationRsvps(
  db: SupabaseClient,
  invitationId: string
): Promise<GuestServiceResult<{ stats: UnifiedRsvpStats; responses: UnifiedRsvpRow[] }>> {
  let res = await fetchAllRowsPaged<Record<string, unknown>>(async (from, to) => {
    const r = await db
      .from("rsvp_guests")
      .select("id, guest_link_id, name, attendance, guest_count, message, event_responses, created_at, updated_at")
      .eq("invitation_id", invitationId)
      .order("created_at", { ascending: false })
      .range(from, to);
    return { data: (r.data as Record<string, unknown>[] | null) ?? null, error: r.error };
  });

  if (res.error && isMissingColumnError(res.error, "guest_link_id|event_responses|updated_at")) {
    res = await fetchAllRowsPaged<Record<string, unknown>>(async (from, to) => {
      const r = await db
        .from("rsvp_guests")
        .select("id, name, attendance, guest_count, message, created_at")
        .eq("invitation_id", invitationId)
        .order("created_at", { ascending: false })
        .range(from, to);
      return { data: (r.data as Record<string, unknown>[] | null) ?? null, error: r.error };
    });
  }

  if (res.error) return { ok: false, status: 500, error: "Gagal memuat data RSVP." };

  const responses: UnifiedRsvpRow[] = res.data.map((r) => ({
    id: r.id as string | number,
    guest_link_id: (r.guest_link_id as string | number | null) ?? null,
    name: String(r.name ?? ""),
    attendance: String(r.attendance ?? ""),
    guest_count: r.guest_count === null || r.guest_count === undefined ? null : Number(r.guest_count),
    message: typeof r.message === "string" ? r.message : null,
    event_responses:
      r.event_responses && typeof r.event_responses === "object" && !Array.isArray(r.event_responses)
        ? (r.event_responses as Record<string, string>)
        : null,
    created_at: String(r.created_at ?? ""),
    updated_at: typeof r.updated_at === "string" ? r.updated_at : null,
  }));

  const stats: UnifiedRsvpStats = { total: responses.length, attending: 0, notAttending: 0, totalGuests: 0 };
  for (const r of responses) {
    if (r.attendance === "attending") {
      stats.attending++;
      stats.totalGuests += Math.max(1, r.guest_count ?? 1);
    } else {
      stats.notAttending++;
    }
  }

  return { ok: true, data: { stats, responses } };
}

export async function deleteInvitationRsvp(
  db: SupabaseClient,
  invitationId: string,
  rsvpId: string | number
): Promise<GuestServiceResult<{ deleted: boolean }>> {
  const { data, error } = await db
    .from("rsvp_guests")
    .delete()
    .eq("invitation_id", invitationId)
    .eq("id", rsvpId)
    .select("id");

  if (error) return { ok: false, status: 500, error: "Gagal menghapus entri RSVP." };
  if (!data || data.length === 0) {
    return { ok: false, status: 404, error: "Data RSVP tidak ditemukan." };
  }
  return { ok: true, data: { deleted: true } };
}

export async function getInvitationGuestSettings(
  db: SupabaseClient,
  invitationId: string
): Promise<GuestServiceResult<InvitationGuestSettingsPayload>> {
  let schemaSupportsExtended = true;
  let rowData: Record<string, unknown> | null = null;
  let queryError: unknown = null;

  const primaryRes = await db
    .from("invitations")
    .select("guest_message_template, rsvp_settings, published_revision_id, draft_revision_id, title")
    .eq("id", invitationId)
    .maybeSingle();

  rowData = (primaryRes.data as Record<string, unknown> | null) ?? null;
  queryError = primaryRes.error;

  if (primaryRes.error && isMissingColumnError(primaryRes.error, "guest_message_template|rsvp_settings")) {
    schemaSupportsExtended = false;
    const fallbackRes = await db
      .from("invitations")
      .select("published_revision_id, draft_revision_id, title")
      .eq("id", invitationId)
      .maybeSingle();
    rowData = (fallbackRes.data as Record<string, unknown> | null) ?? null;
    queryError = fallbackRes.error;
  }

  if (queryError || !rowData) {
    return {
      ok: false,
      status: queryError ? 500 : 404,
      error: queryError ? "Gagal memuat pengaturan tamu." : "Undangan tidak ditemukan.",
    };
  }

  const rsvpSettings: InvitationRsvpSettings = normalizeRsvpSettings(rowData.rsvp_settings);
  if (!rsvpSettings.deadlineNote) {
    const revId = (rowData.published_revision_id ?? rowData.draft_revision_id) as string | null;
    if (revId) {
      const { data: rev } = await db
        .from("invitation_revisions")
        .select("document")
        .eq("id", revId)
        .eq("invitation_id", invitationId)
        .maybeSingle();
      if (rev?.document) {
        const extracted = extractCoupleDisplayFromDoc(rev.document, String(rowData.title ?? ""));
        if (extracted.rsvpDeadlineNote) {
          rsvpSettings.deadlineNote = extracted.rsvpDeadlineNote;
        }
      }
    }
  }

  const messageTemplate =
    typeof rowData.guest_message_template === "string" && rowData.guest_message_template.trim()
      ? rowData.guest_message_template
      : DEFAULT_INVITATION_MESSAGE_TEMPLATE;

  return {
    ok: true,
    data: {
      messageTemplate,
      rsvpSettings,
      schemaSupportsExtended,
    },
  };
}

export async function updateInvitationGuestSettings(
  db: SupabaseClient,
  invitationId: string,
  patch: {
    messageTemplate?: string | null;
    rsvpSettings?: Partial<InvitationRsvpSettings>;
  }
): Promise<GuestServiceResult<InvitationGuestSettingsPayload>> {
  const currentRes = await getInvitationGuestSettings(db, invitationId);
  if (!currentRes.ok) return currentRes;
  if (!currentRes.data.schemaSupportsExtended) {
    return {
      ok: false,
      status: 409,
      error: "Penyimpanan pengaturan pesan & RSVP membutuhkan pembaruan skema (migrasi 047).",
    };
  }

  const nextUpdate: Record<string, unknown> = {};
  if (patch.messageTemplate !== undefined) {
    nextUpdate.guest_message_template =
      patch.messageTemplate && patch.messageTemplate.trim()
        ? patch.messageTemplate.trim()
        : null;
  }
  if (patch.rsvpSettings !== undefined) {
    nextUpdate.rsvp_settings = normalizeRsvpSettings({
      ...currentRes.data.rsvpSettings,
      ...patch.rsvpSettings,
    });
  }

  if (Object.keys(nextUpdate).length > 0) {
    const { error } = await db
      .from("invitations")
      .update(nextUpdate)
      .eq("id", invitationId);
    if (error) {
      return { ok: false, status: 500, error: "Gagal menyimpan pengaturan tamu." };
    }
  }

  return getInvitationGuestSettings(db, invitationId);
}

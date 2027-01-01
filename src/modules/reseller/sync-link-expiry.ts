import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeShareLinkExpiresAt,
  extractLatestEventDateIso,
} from "./edit-link-scopes";

export function isMissingExpiryModeColumnError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "42703" || error.code === "PGRST204") {
    return (error.message ?? "").toLowerCase().includes("expiry_mode");
  }
  return false;
}

export function isMissingSubmittedAtColumnError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "42703" || error.code === "PGRST204") {
    return (error.message ?? "").toLowerCase().includes("client_submitted_at");
  }
  return false;
}

export function isMissingTokenCipherColumnError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "42703" || error.code === "PGRST204") {
    return (error.message ?? "").toLowerCase().includes("token_cipher");
  }
  return false;
}

/**
 * Keeps `expires_at` on active dynamic (`event_plus_30`) share links in sync with the
 * latest event date in the invitation document. Legacy (`fixed`) links are never touched.
 */
export async function syncEventBasedShareLinkExpiries(
  db: SupabaseClient,
  invitationId: string,
  doc: Parameters<typeof extractLatestEventDateIso>[0]
): Promise<{ updated: number; latestEventDateIso: string | null }> {
  const latestEventDateIso = extractLatestEventDateIso(doc);

  const { data: links, error } = await db
    .from("invitation_edit_links")
    .select("id, created_at, expires_at")
    .eq("invitation_id", invitationId)
    .eq("expiry_mode", "event_plus_30")
    .is("revoked_at", null);

  if (error) {
    if (isMissingExpiryModeColumnError(error)) {
      return { updated: 0, latestEventDateIso };
    }
    return { updated: 0, latestEventDateIso };
  }

  let updated = 0;
  for (const row of links ?? []) {
    const nextExpiresAt = computeShareLinkExpiresAt({
      expiryMode: "event_plus_30",
      createdAtIso: typeof row.created_at === "string" ? row.created_at : null,
      latestEventDateIso,
    });
    if (nextExpiresAt === row.expires_at) continue;
    const { error: updErr } = await db
      .from("invitation_edit_links")
      .update({ expires_at: nextExpiresAt })
      .eq("id", row.id)
      .eq("invitation_id", invitationId)
      .eq("expiry_mode", "event_plus_30");
    if (!updErr) updated += 1;
  }

  return { updated, latestEventDateIso };
}

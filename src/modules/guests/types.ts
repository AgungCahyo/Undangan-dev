import type { GuestAttendanceSummary, GuestRsvpMatch } from "@/src/lib/guest-management";

/** Honest sharing state — never claims verified WhatsApp delivery without provider webhook. */
export type GuestShareState = "not_shared" | "copied" | "marked_shared";

/** Effective invitation publication lifecycle relevant to link availability honesty. */
export type InvitationLinkAvailability = "draft" | "published" | "expired" | "suspended";

export interface UnifiedGuestRow {
  id: string | number;
  slug: string;
  name: string;
  phone: string | null;
  relation: string | null;
  personal_note: string | null;
  is_featured: boolean;
  category: string | null;
  side: "groom" | "bride" | null;
  companion_allowance: number | null;
  share_state: GuestShareState;
  copied_at: string | null;
  shared_at: string | null;
  attended_at: string | null;
  views: number;
  first_viewed_at: string | null;
  last_viewed_at: string | null;
  access_token: string | null;
  qr_token: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface UnifiedRsvpRow {
  id: number | string;
  guest_link_id?: string | number | null;
  name: string;
  attendance: "attending" | "not_attending" | string;
  guest_count: number | null;
  message: string | null;
  event_responses?: Record<string, string> | null;
  created_at: string;
  updated_at?: string | null;
}

export interface UnifiedRsvpStats {
  total: number;
  attending: number;
  notAttending: number;
  totalGuests: number;
}

export interface InvitationRsvpSettings {
  isOpen: boolean;
  allowChanges: boolean;
  deadlineDate: string | null;
  deadlineNote: string;
  maxGuestsPerResponse: number;
}

export const DEFAULT_INVITATION_RSVP_SETTINGS: InvitationRsvpSettings = {
  isOpen: true,
  allowChanges: true,
  deadlineDate: null,
  deadlineNote: "",
  maxGuestsPerResponse: 5,
};

export interface InvitationGuestSettingsPayload {
  messageTemplate: string;
  rsvpSettings: InvitationRsvpSettings;
  schemaSupportsExtended: boolean;
}

export interface InvitationGuestListMeta {
  invitationId: string;
  invitationSlug: string;
  invitationTitle: string;
  coupleDisplay: string;
  eventDateDisplay: string;
  linkAvailability: InvitationLinkAvailability;
  schemaSupportsExtended: boolean;
}

export interface InvitationGuestListPayload {
  links: UnifiedGuestRow[];
  rsvpBySlug: Record<string, GuestRsvpMatch>;
  summary: GuestAttendanceSummary;
  shareSummary: {
    notShared: number;
    copied: number;
    markedShared: number;
    attended: number;
  };
  meta?: InvitationGuestListMeta;
}

export interface GuestWorkspaceCapabilities {
  canViewGuests: boolean;
  canWriteGuests: boolean;
  canDeleteGuests: boolean;
  canImportExport: boolean;
  canShareInvitations: boolean;
  canViewRsvp: boolean;
  canDeleteRsvp: boolean;
  canEditMessage: boolean;
  canEditRsvpSettings: boolean;
  canManageAttendance: boolean;
}

export const SHARE_STATE_LABELS: Record<GuestShareState, string> = {
  not_shared: "Belum dibagikan",
  copied: "Tautan disalin",
  marked_shared: "Ditandai dibagikan",
};

export function normalizeShareState(raw: unknown): GuestShareState {
  if (raw === "copied" || raw === "marked_shared" || raw === "not_shared") {
    return raw;
  }
  return "not_shared";
}

export function normalizeRsvpSettings(raw: unknown): InvitationRsvpSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_INVITATION_RSVP_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const rawMax = Number(obj.maxGuestsPerResponse);
  const maxGuestsPerResponse =
    Number.isInteger(rawMax) && rawMax >= 1 && rawMax <= 20
      ? rawMax
      : DEFAULT_INVITATION_RSVP_SETTINGS.maxGuestsPerResponse;

  const deadlineDate =
    typeof obj.deadlineDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.deadlineDate.trim())
      ? obj.deadlineDate.trim()
      : null;

  return {
    isOpen: typeof obj.isOpen === "boolean" ? obj.isOpen : true,
    allowChanges: typeof obj.allowChanges === "boolean" ? obj.allowChanges : true,
    deadlineDate,
    deadlineNote: typeof obj.deadlineNote === "string" ? obj.deadlineNote.trim().slice(0, 200) : "",
    maxGuestsPerResponse,
  };
}

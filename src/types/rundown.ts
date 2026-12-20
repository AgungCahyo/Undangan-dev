/**
 * Rundown acara types (admin-managed agenda items, split into two sessions).
 */
import type { GuestSide } from "@/src/lib/guest-side";

export type RundownSide = GuestSide;

export const RUNDOWN_SIDES = ["groom", "bride"] as const satisfies readonly RundownSide[];

export const RUNDOWN_SIDE_LABELS: Record<RundownSide, string> = {
  groom: "Sesi Pria",
  bride: "Sesi Wanita",
};

export function isRundownSide(value: unknown): value is RundownSide {
  return typeof value === "string" && (RUNDOWN_SIDES as readonly string[]).includes(value);
}

export interface RundownItem {
  id: number;
  side: RundownSide;
  time_label: string;
  title: string;
  note: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface RundownItemInput {
  side: RundownSide;
  time_label: string;
  title: string;
  note: string;
}

export const RUNDOWN_COLUMNS =
  "id, side, time_label, title, note, sort_order, created_at, updated_at";

export const RUNDOWN_LIMITS = {
  timeLabel: 20,
  title: 120,
  note: 300,
} as const;

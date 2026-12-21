export const RESELLER_ORDER_STATUSES = [
  "draft_order",
  "waiting_data",
  "review",
  "ready_to_publish",
  "published",
  "completed",
  "cancelled",
] as const;

export type ResellerOrderStatus = (typeof RESELLER_ORDER_STATUSES)[number];

const ALLOWED_RESELLER_ORDER_TRANSITIONS: Record<
  ResellerOrderStatus,
  readonly ResellerOrderStatus[]
> = {
  draft_order: ["waiting_data", "review", "ready_to_publish", "cancelled"],
  waiting_data: ["review", "ready_to_publish", "cancelled"],
  review: ["waiting_data", "ready_to_publish", "cancelled"],
  ready_to_publish: ["review", "published", "cancelled"],
  published: ["completed", "cancelled"],
  completed: [],
  cancelled: ["draft_order"],
};

/** Returns valid next order statuses from the current reseller order status. */
export function getAllowedNextResellerOrderStatuses(
  current: ResellerOrderStatus
): readonly ResellerOrderStatus[] {
  return ALLOWED_RESELLER_ORDER_TRANSITIONS[current] ?? [];
}

/** Validates whether transitioning a reseller order status is permitted (same status is idempotent). */
export function canTransitionResellerOrderStatus(
  from: ResellerOrderStatus,
  to: ResellerOrderStatus
): boolean {
  if (from === to) return true;
  return getAllowedNextResellerOrderStatuses(from).includes(to);
}

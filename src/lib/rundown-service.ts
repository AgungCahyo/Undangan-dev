import { adminFetch } from "./admin-fetch";
import type { RundownItem, RundownItemInput } from "@/src/types/rundown";

/** Admin-only rundown calls. All go through the PIN-aware adminFetch helper. */
export async function fetchRundownItems(): Promise<RundownItem[]> {
  const { items } = await adminFetch<{ items: RundownItem[] }>(
    "/api/admin/rundown-items",
    "GET"
  );
  return items;
}

export async function createRundownItem(input: RundownItemInput): Promise<RundownItem> {
  const { item } = await adminFetch<{ item: RundownItem }>(
    "/api/admin/rundown-items",
    "POST",
    input
  );
  return item;
}

export async function updateRundownItem(
  id: number,
  patch: Partial<RundownItemInput>
): Promise<void> {
  await adminFetch("/api/admin/rundown-items", "PATCH", { id, ...patch });
}

export async function deleteRundownItem(id: number): Promise<void> {
  await adminFetch("/api/admin/rundown-items", "DELETE", { id });
}

export async function reorderRundownItems(ids: number[]): Promise<void> {
  await adminFetch("/api/admin/rundown-items", "PUT", { ids });
}

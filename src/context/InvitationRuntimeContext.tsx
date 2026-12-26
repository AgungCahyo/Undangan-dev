"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { TemplateId } from "@/src/templates/types";
import type {
  InvitationEntitlementFlags,
  TemplateCapabilityResolutionMap,
} from "@/src/templates/shared/capabilities";
import type { NormalizedInvitationRuntimeData } from "@/src/templates/shared/normalization";

export type InvitationRenderMode = "editor" | "preview" | "published";

export function resolveInvitationRenderMode(options: {
  renderMode?: InvitationRenderMode;
  mode?: "public" | "editor";
  isPreview?: boolean;
}): InvitationRenderMode {
  if (options.renderMode) return options.renderMode;
  if (options.mode === "editor") return "editor";
  if (options.isPreview) return "preview";
  return "published";
}

export interface InvitationRuntimeValue {
  invitationSlug?: string;
  invitationId?: string;
  templateId?: TemplateId;
  templateVersion?: string;
  isArchivedTemplateVersion?: boolean;
  metaTitle?: string;
  coupleNames?: string;
  brideShortName?: string;
  groomShortName?: string;
  displayDate?: string;
  /** Explicit rendering mode across editor, interactive preview, and published invitation. */
  renderMode?: InvitationRenderMode;
  /** True for non-published simulations/editor canvas (skips live guest API mutations). */
  isPreview?: boolean;
  /** Canonical capability map resolved once per invitation render boundary. */
  capabilities?: TemplateCapabilityResolutionMap;
  /** Normalized serializable invitation runtime data (no synthetic events). */
  runtimeData?: NormalizedInvitationRuntimeData;
  /** Optional entitlement flags provided by the caller/server boundary. */
  entitlements?: InvitationEntitlementFlags | null;
}

const InvitationRuntimeContext = createContext<InvitationRuntimeValue>({
  renderMode: "published",
  isPreview: false,
});

export function InvitationRuntimeProvider({
  invitationSlug,
  invitationId,
  templateId,
  templateVersion,
  isArchivedTemplateVersion,
  metaTitle,
  coupleNames,
  brideShortName,
  groomShortName,
  displayDate,
  renderMode,
  isPreview,
  capabilities,
  runtimeData,
  entitlements,
  children,
}: InvitationRuntimeValue & { children: ReactNode }) {
  const resolvedRenderMode = resolveInvitationRenderMode({ renderMode, isPreview });
  const value = useMemo<InvitationRuntimeValue>(
    () => ({
      invitationSlug,
      invitationId,
      templateId,
      templateVersion,
      isArchivedTemplateVersion,
      metaTitle,
      coupleNames,
      brideShortName,
      groomShortName,
      displayDate,
      renderMode: resolvedRenderMode,
      isPreview: resolvedRenderMode !== "published",
      capabilities,
      runtimeData,
      entitlements,
    }),
    [
      invitationSlug,
      invitationId,
      templateId,
      templateVersion,
      isArchivedTemplateVersion,
      metaTitle,
      coupleNames,
      brideShortName,
      groomShortName,
      displayDate,
      resolvedRenderMode,
      capabilities,
      runtimeData,
      entitlements,
    ]
  );

  return (
    <InvitationRuntimeContext.Provider value={value}>
      {children}
    </InvitationRuntimeContext.Provider>
  );
}

export function useInvitationRuntime(): InvitationRuntimeValue {
  return useContext(InvitationRuntimeContext);
}

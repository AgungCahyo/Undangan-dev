"use client";

import { createContext, useContext, type ReactNode } from "react";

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
  metaTitle?: string;
  coupleNames?: string;
  brideShortName?: string;
  groomShortName?: string;
  displayDate?: string;
  /** Explicit rendering mode across editor, interactive preview, and published invitation. */
  renderMode?: InvitationRenderMode;
  /** True for non-published simulations/editor canvas (skips live guest API mutations). */
  isPreview?: boolean;
}

const InvitationRuntimeContext = createContext<InvitationRuntimeValue>({
  renderMode: "published",
  isPreview: false,
});

export function InvitationRuntimeProvider({
  invitationSlug,
  invitationId,
  metaTitle,
  coupleNames,
  brideShortName,
  groomShortName,
  displayDate,
  renderMode,
  isPreview,
  children,
}: InvitationRuntimeValue & { children: ReactNode }) {
  const resolvedRenderMode = resolveInvitationRenderMode({ renderMode, isPreview });

  return (
    <InvitationRuntimeContext.Provider
      value={{
        invitationSlug,
        invitationId,
        metaTitle,
        coupleNames,
        brideShortName,
        groomShortName,
        displayDate,
        renderMode: resolvedRenderMode,
        isPreview: resolvedRenderMode !== "published",
      }}
    >
      {children}
    </InvitationRuntimeContext.Provider>
  );
}

export function useInvitationRuntime(): InvitationRuntimeValue {
  return useContext(InvitationRuntimeContext);
}

"use client";

import { createContext, useContext, type ReactNode } from "react";

export interface InvitationRuntimeValue {
  invitationSlug?: string;
  invitationId?: string;
  metaTitle?: string;
  coupleNames?: string;
  brideShortName?: string;
  groomShortName?: string;
  displayDate?: string;
  /** True for template previews and Visual Studio editor canvas (skips live API calls). */
  isPreview?: boolean;
}

const InvitationRuntimeContext = createContext<InvitationRuntimeValue>({});

export function InvitationRuntimeProvider({
  invitationSlug,
  invitationId,
  metaTitle,
  coupleNames,
  brideShortName,
  groomShortName,
  displayDate,
  isPreview,
  children,
}: InvitationRuntimeValue & { children: ReactNode }) {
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
        isPreview,
      }}
    >
      {children}
    </InvitationRuntimeContext.Provider>
  );
}

export function useInvitationRuntime(): InvitationRuntimeValue {
  return useContext(InvitationRuntimeContext);
}

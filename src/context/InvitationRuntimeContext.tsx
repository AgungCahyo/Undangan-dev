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
      }}
    >
      {children}
    </InvitationRuntimeContext.Provider>
  );
}

export function useInvitationRuntime(): InvitationRuntimeValue {
  return useContext(InvitationRuntimeContext);
}

"use client";

import { createContext, useContext, type ReactNode } from "react";

interface InvitationRuntimeValue {
  invitationSlug?: string;
}

const InvitationRuntimeContext = createContext<InvitationRuntimeValue>({});

export function InvitationRuntimeProvider({
  invitationSlug,
  children,
}: {
  invitationSlug?: string;
  children: ReactNode;
}) {
  return (
    <InvitationRuntimeContext.Provider value={{ invitationSlug }}>
      {children}
    </InvitationRuntimeContext.Provider>
  );
}

export function useInvitationRuntime(): InvitationRuntimeValue {
  return useContext(InvitationRuntimeContext);
}

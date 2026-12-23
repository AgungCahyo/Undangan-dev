import { describe, expect, it } from "vitest";
import {
  pickPersonalWorkspace,
  pickResellerWorkspace,
  summarizeWorkspaceContexts,
} from "./workspace-tenant";
import type { WorkspaceSummary } from "@/src/modules/invitations/supabase-repository";

const resellerWs: WorkspaceSummary = {
  id: "ws-reseller",
  name: "Studio Harmoni",
  slug: "studio-harmoni",
  role: "owner",
  tenantType: "reseller",
  status: "active",
};

const personalEditorWs: WorkspaceSummary = {
  id: "ws-personal-editor",
  name: "Rina & Bagas",
  slug: "rina-bagas",
  role: "editor",
  tenantType: "personal",
  status: "active",
};

const personalOwnerWs: WorkspaceSummary = {
  id: "ws-personal-owner",
  name: "Nadia Putri",
  slug: "nadia-putri",
  role: "owner",
  tenantType: "personal",
  status: "active",
};

describe("workspace-tenant context helpers", () => {
  it("selects owned personal workspace deterministically even when reseller comes first", () => {
    const picked = pickPersonalWorkspace([resellerWs, personalEditorWs, personalOwnerWs]);
    expect(picked?.id).toBe("ws-personal-owner");
  });

  it("returns undefined for pickResellerWorkspace when user only has personal workspaces", () => {
    expect(pickResellerWorkspace([personalOwnerWs])).toBeUndefined();
  });

  it("selects approved reseller workspace cleanly", () => {
    const picked = pickResellerWorkspace([personalOwnerWs, resellerWs]);
    expect(picked?.id).toBe("ws-reseller");
  });

  it("summarizes dual-context memberships accurately", () => {
    const dual = summarizeWorkspaceContexts([personalOwnerWs, resellerWs]);
    expect(dual.hasPersonal).toBe(true);
    expect(dual.hasReseller).toBe(true);
    expect(dual.personalWorkspace?.id).toBe("ws-personal-owner");
    expect(dual.resellerWorkspace?.id).toBe("ws-reseller");

    const single = summarizeWorkspaceContexts([personalOwnerWs]);
    expect(single.hasPersonal).toBe(true);
    expect(single.hasReseller).toBe(false);
  });
});

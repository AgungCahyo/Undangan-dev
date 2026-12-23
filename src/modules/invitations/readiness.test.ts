import { describe, expect, it } from "vitest";
import { nadiaDimasDocument } from "./seeds/nadia-dimas";
import {
  derivePublicationLifecycleStatus,
  evaluatePublicationReadiness,
  getBillingStatusLabel,
  getPublicationStatusLabel,
} from "./readiness";

describe("publication readiness & lifecycle separation", () => {
  it("marks a complete document with valid slug as ready to publish", () => {
    const res = evaluatePublicationReadiness(nadiaDimasDocument, "nadia-dimas");
    expect(res.ready).toBe(true);
    expect(res.missingCount).toBe(0);
    expect(res.checks.every((c) => c.passed)).toBe(true);
  });

  it("flags invalid slug, missing couple info, missing cover, and hidden/empty events", () => {
    const broken = structuredClone(nadiaDimasDocument);
    broken.couple.bride.fullName = " ";
    broken.cover.image = "";
    broken.wedding.date = "2026/12/31";
    broken.sections = broken.sections.map((s) =>
      s.type === "events" ? { ...s, visible: false } : s
    );

    const res = evaluatePublicationReadiness(broken, "X");
    expect(res.ready).toBe(false);
    expect(res.missingCount).toBeGreaterThanOrEqual(4);

    const byKey = new Map(res.checks.map((c) => [c.key, c]));
    expect(byKey.get("slug")?.passed).toBe(false);
    expect(byKey.get("couple")?.passed).toBe(false);
    expect(byKey.get("cover")?.passed).toBe(false);
    expect(byKey.get("date")?.passed).toBe(false);
    expect(byKey.get("event")?.passed).toBe(false);
  });

  it("blocks publication for a freshly created clean draft without masking missing fields", async () => {
    const { buildStarterInvitationDocument } = await import("./starter");
    const clean = buildStarterInvitationDocument({
      starterKey: "editorial-gold",
      title: "",
    });
    const res = evaluatePublicationReadiness(clean, "calon-pengantin-123");
    expect(res.ready).toBe(false);
    expect(res.missingCount).toBe(4);
    const byKey = new Map(res.checks.map((c) => [c.key, c]));
    expect(byKey.get("couple")?.passed).toBe(false);
    expect(byKey.get("date")?.passed).toBe(false);
    expect(byKey.get("cover")?.passed).toBe(false);
    expect(byKey.get("event")?.passed).toBe(false);
    expect(byKey.get("slug")?.passed).toBe(true);
  });

  it("derives independent publication lifecycle states", () => {
    const now = Date.parse("2026-12-20T00:00:00Z");

    expect(derivePublicationLifecycleStatus({ dbStatus: "draft", ready: false, nowMs: now })).toBe(
      "draft"
    );
    expect(derivePublicationLifecycleStatus({ dbStatus: "draft", ready: true, nowMs: now })).toBe(
      "ready"
    );
    expect(
      derivePublicationLifecycleStatus({ dbStatus: "published", ready: true, nowMs: now })
    ).toBe("published");
    expect(
      derivePublicationLifecycleStatus({
        dbStatus: "published",
        expiresAt: "2026-12-01T00:00:00Z",
        ready: true,
        nowMs: now,
      })
    ).toBe("expired");
    expect(
      derivePublicationLifecycleStatus({
        dbStatus: "suspended",
        expiresAt: "2026-12-01T00:00:00Z",
        ready: true,
        nowMs: now,
      })
    ).toBe("suspended");
    expect(
      derivePublicationLifecycleStatus({ dbStatus: "archived", ready: true, nowMs: now })
    ).toBe("archived");
  });

  it("returns distinct Indonesian labels for publication and billing statuses", () => {
    expect(getPublicationStatusLabel("draft")).toBe("Draft");
    expect(getPublicationStatusLabel("ready")).toBe("Siap Terbit");
    expect(getPublicationStatusLabel("published")).toBe("Terbit");
    expect(getPublicationStatusLabel("suspended")).toBe("Ditangguhkan");
    expect(getPublicationStatusLabel("expired")).toBe("Kedaluwarsa");
    expect(getPublicationStatusLabel("archived")).toBe("Diarsipkan");

    expect(getBillingStatusLabel("unpaid")).toBe("Belum Dibayar");
    expect(getBillingStatusLabel("pending_verification")).toBe("Menunggu Verifikasi");
    expect(getBillingStatusLabel("paid")).toBe("Lunas");
    expect(getBillingStatusLabel("refunded")).toBe("Refund");
    expect(getBillingStatusLabel("expired")).toBe("Kedaluwarsa");
  });
});

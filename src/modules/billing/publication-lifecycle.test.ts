import { describe, expect, it } from "vitest";
import {
  computeRenewalWindow,
  evaluatePublicationLifecycle,
  isPublicationExpiryEnforced,
  needsRenewalInvitationSync,
} from "./publication-lifecycle";

describe("publication lifecycle & renewal (OD-03 / OD-04)", () => {
  it("defaults automatic expiry enforcement to false for production safety", () => {
    const prev = process.env.PUBLICATION_EXPIRY_ENFORCED;
    delete process.env.PUBLICATION_EXPIRY_ENFORCED;
    expect(isPublicationExpiryEnforced()).toBe(false);
    if (prev !== undefined) process.env.PUBLICATION_EXPIRY_ENFORCED = prev;
  });

  it("transitions active -> grace_period (30d) -> archive_eligible without affecting legacy root", () => {
    const expiresAt = "2027-01-01T00:00:00.000Z";
    const graceEndsAt = "2027-01-31T00:00:00.000Z";

    const active = evaluatePublicationLifecycle({
      status: "published",
      expiresAt,
      graceEndsAt,
      nowMs: Date.parse("2026-12-20T00:00:00.000Z"),
    });
    expect(active.state).toBe("active");
    expect(active.isPubliclyAccessible).toBe(true);
    expect(active.shouldArchive).toBe(false);
    expect(active.daysUntilExpiry).toBe(12);

    const grace = evaluatePublicationLifecycle({
      status: "published",
      expiresAt,
      graceEndsAt,
      nowMs: Date.parse("2027-01-15T00:00:00.000Z"),
    });
    expect(grace.state).toBe("grace_period");
    expect(grace.isPubliclyAccessible).toBe(true);
    expect(grace.shouldArchive).toBe(false);
    expect(grace.daysRemainingInGrace).toBe(16);

    const archiveEligible = evaluatePublicationLifecycle({
      status: "published",
      expiresAt,
      graceEndsAt,
      nowMs: Date.parse("2027-02-01T00:00:00.000Z"),
    });
    expect(archiveEligible.state).toBe("archive_eligible");
    expect(archiveEligible.isPubliclyAccessible).toBe(false);
    expect(archiveEligible.shouldArchive).toBe(true);

    const legacy = evaluatePublicationLifecycle({
      status: "published",
      isLegacyRoot: true,
      expiresAt,
      graceEndsAt,
      nowMs: Date.parse("2030-01-01T00:00:00.000Z"),
    });
    expect(legacy.state).toBe("unbounded");
    expect(legacy.isPubliclyAccessible).toBe(true);
    expect(legacy.shouldArchive).toBe(false);
  });

  it("extends renewal window from current expiry if still active, or from now if expired", () => {
    const now = new Date("2026-12-21T00:00:00.000Z");

    const activeExt = computeRenewalWindow("2027-06-01T00:00:00.000Z", now);
    expect(activeExt.startsAt).toBe("2027-06-01T00:00:00.000Z");
    expect(activeExt.endsAt).toBe("2028-06-01T00:00:00.000Z");
    expect(activeExt.graceEndsAt).toBe("2028-07-01T00:00:00.000Z");

    const expiredExt = computeRenewalWindow("2026-01-01T00:00:00.000Z", now);
    expect(expiredExt.startsAt).toBe("2026-12-21T00:00:00.000Z");
    expect(expiredExt.endsAt).toBe("2027-12-21T00:00:00.000Z");
    expect(expiredExt.graceEndsAt).toBe("2028-01-20T00:00:00.000Z");
  });

  it("detects when a retried renewal webhook still needs to sync invitations without regressing newer renewals", () => {
    // Stale expiry after period row was inserted but invitation update failed
    expect(
      needsRenewalInvitationSync({
        currentStatus: "published",
        currentExpiresAt: "2027-01-01T00:00:00.000Z",
        currentGraceEndsAt: "2027-01-31T00:00:00.000Z",
        periodEndsAt: "2028-01-01T00:00:00.000Z",
        periodGraceEndsAt: "2028-01-31T00:00:00.000Z",
      })
    ).toBe(true);

    // Archived invitation still needs status restore even if expires_at matched
    expect(
      needsRenewalInvitationSync({
        currentStatus: "archived",
        currentExpiresAt: "2028-01-01T00:00:00.000Z",
        currentGraceEndsAt: "2028-01-31T00:00:00.000Z",
        periodEndsAt: "2028-01-01T00:00:00.000Z",
        periodGraceEndsAt: "2028-01-31T00:00:00.000Z",
      })
    ).toBe(true);

    // Grace window behind at exact same expiry boundary
    expect(
      needsRenewalInvitationSync({
        currentStatus: "published",
        currentExpiresAt: "2028-01-01T00:00:00.000Z",
        currentGraceEndsAt: "2027-01-31T00:00:00.000Z",
        periodEndsAt: "2028-01-01T00:00:00.000Z",
        periodGraceEndsAt: "2028-01-31T00:00:00.000Z",
      })
    ).toBe(true);

    // Already synced cleanly
    expect(
      needsRenewalInvitationSync({
        currentStatus: "published",
        currentExpiresAt: "2028-01-01T00:00:00.000Z",
        currentGraceEndsAt: "2028-01-31T00:00:00.000Z",
        periodEndsAt: "2028-01-01T00:00:00.000Z",
        periodGraceEndsAt: "2028-01-31T00:00:00.000Z",
      })
    ).toBe(false);

    // Already superseded by a newer renewal — must NOT regress
    expect(
      needsRenewalInvitationSync({
        currentStatus: "published",
        currentExpiresAt: "2029-01-01T00:00:00.000Z",
        currentGraceEndsAt: "2029-01-31T00:00:00.000Z",
        periodEndsAt: "2028-01-01T00:00:00.000Z",
        periodGraceEndsAt: "2028-01-31T00:00:00.000Z",
      })
    ).toBe(false);
  });
});

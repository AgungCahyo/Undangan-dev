import { describe, expect, it } from "vitest";
import { buildGuestSegment, buildGuestSlugCandidates, splitGuestSegment } from "./guest-token";

const TOKEN = "0123456789abcdef";

describe("guest segment", () => {
  it("splits slug and token", () => {
    expect(splitGuestSegment(`Budi%20Santoso~${TOKEN}`)).toEqual({ slug: "Budi%20Santoso", token: TOKEN });
  });

  it("splits slug and token when tilde is percent-encoded (%7E)", () => {
    expect(splitGuestSegment(`budi%7E${TOKEN}`)).toEqual({ slug: "budi", token: TOKEN });
    expect(splitGuestSegment(`Budi%20Santoso%7e${TOKEN}`)).toEqual({
      slug: "Budi%20Santoso",
      token: TOKEN,
    });
  });

  it("lowercases the token", () => {
    expect(splitGuestSegment(`Budi~${TOKEN.toUpperCase()}`).token).toBe(TOKEN);
  });

  it("treats bare or malformed segments as legacy without identity", () => {
    expect(splitGuestSegment("Budi")).toEqual({ slug: "Budi", token: null });
    expect(splitGuestSegment("Budi~abc")).toEqual({ slug: "Budi~abc", token: null });
    expect(splitGuestSegment(`~${TOKEN}`)).toEqual({ slug: `~${TOKEN}`, token: null });
  });

  it("round-trips with buildGuestSegment", () => {
    expect(buildGuestSegment("Budi", TOKEN)).toBe(`Budi~${TOKEN}`);
    expect(buildGuestSegment("Budi", null)).toBe("Budi");
    expect(buildGuestSegment("Budi")).toBe("Budi");
  });

  it("builds decoded and encoded slug candidates", () => {
    expect(buildGuestSlugCandidates("Budi%20Santoso")).toEqual([
      "Budi%20Santoso",
      "Budi Santoso",
    ]);
    expect(buildGuestSlugCandidates("Budi Santoso")).toEqual([
      "Budi Santoso",
      "Budi%20Santoso",
    ]);
  });
});


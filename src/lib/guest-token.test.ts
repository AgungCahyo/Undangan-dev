import { describe, expect, it } from "vitest";
import { buildGuestSegment, splitGuestSegment } from "./guest-token";

const TOKEN = "0123456789abcdef";

describe("guest segment", () => {
  it("splits slug and token", () => {
    expect(splitGuestSegment(`Budi%20Santoso~${TOKEN}`)).toEqual({ slug: "Budi%20Santoso", token: TOKEN });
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
});

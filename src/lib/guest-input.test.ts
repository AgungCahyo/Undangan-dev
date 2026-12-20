import { describe, expect, it } from "vitest";
import { parseGuestLines } from "./guest-input";

describe("parseGuestLines", () => {
  it("parses name-only lines and skips blanks", () => {
    expect(parseGuestLines("Budi\n\n  Siti  \n")).toEqual({
      guests: [
        { name: "Budi", phone: null },
        { name: "Siti", phone: null },
      ],
      invalid: [],
    });
  });

  it("parses explicit separators and normalizes the phone", () => {
    const r = parseGuestLines("Andi, 0812-3456-7890\nBudi; +62 813 4567 8901\nCici\t0814 5678 9012\nDedi|815 6789 0123");
    expect(r.invalid).toEqual([]);
    expect(r.guests.map((g) => g.phone)).toEqual([
      "6281234567890",
      "6281345678901",
      "6281456789012",
      "6281567890123",
    ]);
  });

  it("parses a trailing number without separator", () => {
    expect(parseGuestLines("Pak Haji Slamet 081234567890").guests).toEqual([
      { name: "Pak Haji Slamet", phone: "6281234567890" },
    ]);
  });

  it("strips dangling separators from the name", () => {
    expect(parseGuestLines("Andi,").guests).toEqual([{ name: "Andi", phone: null }]);
  });

  it("reports invalid phone numbers instead of dropping them", () => {
    const r = parseGuestLines("Andi, 0812\nBudi");
    expect(r.invalid).toEqual(["Andi, 0812"]);
    expect(r.guests).toEqual([{ name: "Budi", phone: null }]);
  });

  it("merges duplicate names and keeps the latest known phone", () => {
    const r = parseGuestLines("Budi\nBudi, 0812-3456-7890\nBudi");
    expect(r.guests).toEqual([{ name: "Budi", phone: "6281234567890" }]);
  });

  it("treats names that differ only by case as different guests (current behavior)", () => {
    expect(parseGuestLines("Budi\nbudi").guests.map((g) => g.name)).toEqual(["Budi", "budi"]);
  });
});

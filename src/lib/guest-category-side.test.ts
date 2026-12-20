import { describe, expect, it } from "vitest";
import { DEFAULT_GUEST_CATEGORY, isGuestCategory, toGuestCategory } from "./guest-category";
import { isGuestSide, toGuestSide } from "./guest-side";

describe("guest category", () => {
  it("accepts only known categories", () => {
    expect(isGuestCategory("kudus")).toBe(true);
    expect(isGuestCategory("wonogiri")).toBe(true);
    expect(isGuestCategory("jakarta")).toBe(false);
    expect(isGuestCategory(null)).toBe(false);
  });
  it("falls back to the least-privilege default", () => {
    expect(DEFAULT_GUEST_CATEGORY).toBe("kudus");
    expect(toGuestCategory("wonogiri")).toBe("wonogiri");
    expect(toGuestCategory("???")).toBe("kudus");
    expect(toGuestCategory(undefined)).toBe("kudus");
  });
});

describe("guest side", () => {
  it("maps unknown values to null (unset)", () => {
    expect(toGuestSide("groom")).toBe("groom");
    expect(toGuestSide("bride")).toBe("bride");
    expect(toGuestSide("x")).toBeNull();
    expect(toGuestSide(null)).toBeNull();
    expect(isGuestSide("groom")).toBe(true);
  });
});

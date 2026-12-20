import { describe, expect, it } from "vitest";
import { normalizeIdPhone } from "./phone";

describe("normalizeIdPhone", () => {
  it.each([
    ["0812-3456-7890", "6281234567890"],
    ["+62 812 3456 7890", "6281234567890"],
    ["812 3456 7890", "6281234567890"],
    ["6281234567890", "6281234567890"],
    ["0062 812 3456 7890", "6281234567890"],
    ["(0812) 3456.7890", "6281234567890"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizeIdPhone(input)).toBe(expected);
  });

  it.each([null, undefined, "", "abc", "0212345678", "08123", "0812345678901234567"])(
    "rejects %s",
    (input) => {
      expect(normalizeIdPhone(input as string | null | undefined)).toBeNull();
    },
  );
});

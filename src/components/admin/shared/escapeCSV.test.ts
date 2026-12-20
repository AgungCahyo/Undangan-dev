import { describe, expect, it } from "vitest";
import { escapeCSVField } from "./escapeCSV";

describe("escapeCSVField", () => {
  it("passes plain values through", () => {
    expect(escapeCSVField("Budi")).toBe("Budi");
    expect(escapeCSVField(3)).toBe("3");
    expect(escapeCSVField(null)).toBe("");
    expect(escapeCSVField(undefined)).toBe("");
  });
  it("quotes commas, quotes and newlines", () => {
    expect(escapeCSVField("a,b")).toBe('"a,b"');
    expect(escapeCSVField('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCSVField("a\nb")).toBe('"a\nb"');
  });
  it("neutralizes spreadsheet formulas in strings", () => {
    for (const v of ["=SUM(A1)", "+1", "-1", "@cmd", "\tx"]) {
      expect(escapeCSVField(v).startsWith("'")).toBe(true);
    }
  });
  it("does not prefix negative numbers (number type)", () => {
    expect(escapeCSVField(-5)).toBe("-5");
  });
});

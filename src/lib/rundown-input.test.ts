import { describe, expect, it } from "vitest";
import {
  formatRundownTime,
  normalizeRundownInput,
  normalizeRundownPatch,
  parseRundownId,
  parseRundownOrder,
  parseRundownTime,
} from "./rundown-input";

const base = {
  side: "groom" as const,
  time_label: "08.00 - 09.00",
  title: "Akad Nikah",
};

describe("formatRundownTime / parseRundownTime", () => {
  it("builds and splits a stored time range", () => {
    expect(formatRundownTime("08:00", "09:30")).toBe("08.00 - 09.30");
    expect(parseRundownTime("08.00 - 09.30")).toEqual({
      start: "08:00",
      end: "09:30",
    });
  });

  it("normalizes single-digit hours and supports en/em dashes", () => {
    expect(formatRundownTime("8:00", "9:05")).toBe("08.00 - 09.05");
    expect(parseRundownTime("08.00 – 09.00")).toEqual({
      start: "08:00",
      end: "09:00",
    });
  });

  it("leaves a missing side empty", () => {
    expect(formatRundownTime("08:00", "")).toBe("08.00");
    expect(formatRundownTime("", "09:00")).toBe("");
    expect(parseRundownTime("08.00")).toEqual({ start: "08:00", end: "" });
  });
});

describe("normalizeRundownInput", () => {
  it("trims fields and defaults an omitted note to empty", () => {
    expect(
      normalizeRundownInput({
        ...base,
        time_label: "  08.00 - 09.00  ",
        title: "  Akad Nikah ",
      })
    ).toEqual({
      ok: true,
      value: {
        side: "groom",
        time_label: "08.00 - 09.00",
        title: "Akad Nikah",
        note: "",
      },
    });
  });

  it("rejects a missing session, time, or activity", () => {
    expect(normalizeRundownInput({ time_label: base.time_label, title: "Akad" })).toMatchObject({
      ok: false,
      error: "Pilih sesi rundown (pria / wanita).",
    });
    expect(normalizeRundownInput({ ...base, title: "" })).toMatchObject({
      ok: false,
      error: "Kegiatan wajib diisi.",
    });
    expect(normalizeRundownInput({ ...base, time_label: "" })).toMatchObject({
      ok: false,
      error: "Jam wajib diisi.",
    });
  });

  it("requires a complete time range", () => {
    expect(normalizeRundownInput({ ...base, time_label: "08.00" })).toMatchObject({
      ok: false,
      error: "Jam harus berupa rentang, mis. 08.00 - 09.00.",
    });
  });

  it("rejects an unknown session", () => {
    expect(normalizeRundownInput({ ...base, side: "family" })).toMatchObject({
      ok: false,
      error: "Pilih sesi rundown (pria / wanita).",
    });
  });
});

describe("normalizeRundownPatch", () => {
  it("keeps only fields that are present", () => {
    expect(normalizeRundownPatch({ id: 1, note: "Lantai 2" })).toEqual({
      ok: true,
      value: { note: "Lantai 2" },
    });
    expect(normalizeRundownPatch({ id: 1, side: "bride" })).toEqual({
      ok: true,
      value: { side: "bride" },
    });
  });

  it("rejects an empty patch and blank required fields", () => {
    expect(normalizeRundownPatch({ id: 1 })).toMatchObject({ ok: false });
    expect(normalizeRundownPatch({ title: "   " })).toMatchObject({
      ok: false,
      error: "Kegiatan wajib diisi.",
    });
    expect(normalizeRundownPatch({ time_label: "08.00" })).toMatchObject({
      ok: false,
      error: "Jam harus berupa rentang, mis. 08.00 - 09.00.",
    });
  });
});

describe("parseRundownOrder", () => {
  it("accepts a unique list of positive ids", () => {
    expect(parseRundownOrder([3, 1, 2])).toEqual({ ok: true, value: [3, 1, 2] });
  });

  it("rejects empty lists, duplicates, and invalid ids", () => {
    expect(parseRundownOrder([])).toMatchObject({ ok: false });
    expect(parseRundownOrder([1, 1])).toMatchObject({ ok: false });
    expect(parseRundownOrder([1, "2"])).toMatchObject({ ok: false });
    expect(parseRundownOrder([1, 0])).toMatchObject({ ok: false });
  });

  it("only accepts positive safe integer ids", () => {
    expect(parseRundownId(7)).toBe(7);
    expect(parseRundownId("7")).toBeNull();
    expect(parseRundownId(-1)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import {
  EMPTY_FILTERS,
  buildFacets,
  groupGuests,
  hasActiveFilters,
  matchesFilters,
  type GuestFacets,
} from "./guest-grouping";

const f = (p: Partial<GuestFacets> = {}): GuestFacets => ({
  side: null,
  category: "kudus",
  wa: "pending",
  opened: false,
  ...p,
});

describe("buildFacets", () => {
  it("derives wa status from phone and status", () => {
    expect(buildFacets(undefined, undefined).wa).toBe("nophone");
    expect(buildFacets(undefined, { phone: "", status: "sent" }).wa).toBe("nophone");
    expect(buildFacets(undefined, { phone: "62", status: "sent" }).wa).toBe("sent");
    expect(buildFacets(undefined, { phone: "62", status: "failed" }).wa).toBe("failed");
    expect(buildFacets(undefined, { phone: "62", status: "sending" }).wa).toBe("sending");
    expect(buildFacets(undefined, { phone: "62", status: "whatever" }).wa).toBe("pending");
  });
  it("normalizes side/category/opened", () => {
    expect(buildFacets({ side: "bride", category: "wonogiri", first_viewed_at: "x" }, undefined)).toMatchObject({
      side: "bride",
      category: "wonogiri",
      opened: true,
    });
    expect(buildFacets({ side: "??", category: "??" }, undefined)).toMatchObject({
      side: null,
      category: "kudus",
      opened: false,
    });
  });
});

describe("matchesFilters / hasActiveFilters", () => {
  it("matches name case-insensitively", () => {
    expect(matchesFilters("Budi Santoso", f(), { ...EMPTY_FILTERS, q: " santo " })).toBe(true);
    expect(matchesFilters("Budi", f(), { ...EMPTY_FILTERS, q: "siti" })).toBe(false);
  });
  it("filters on facets", () => {
    expect(matchesFilters("x", f({ side: null }), { ...EMPTY_FILTERS, side: "unset" })).toBe(true);
    expect(matchesFilters("x", f({ side: "groom" }), { ...EMPTY_FILTERS, side: "unset" })).toBe(false);
    expect(matchesFilters("x", f({ opened: true }), { ...EMPTY_FILTERS, opened: "unopened" })).toBe(false);
    expect(matchesFilters("x", f({ category: "wonogiri" }), { ...EMPTY_FILTERS, category: "kudus" })).toBe(false);
  });
  it("detects active filters", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, q: "  " })).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, wa: "sent" })).toBe(true);
  });
});

describe("groupGuests", () => {
  const items = [
    { n: "a", f: f({ side: "groom", wa: "sent" }) },
    { n: "b", f: f({ side: null, wa: "failed", opened: true }) },
    { n: "c", f: f({ side: "bride", category: "wonogiri", wa: "pending" }) },
  ];
  const by = (g: ReturnType<typeof groupGuests<(typeof items)[number]>>) => g.map((x) => [x.key, x.items.map((i) => i.n)]);

  it("none → single group", () => {
    expect(by(groupGuests(items, (i) => i.f, "none"))).toEqual([["all", ["a", "b", "c"]]]);
  });
  it("side keeps fixed order and puts unset last", () => {
    expect(by(groupGuests(items, (i) => i.f, "side"))).toEqual([["groom", ["a"]], ["bride", ["c"]], ["unset", ["b"]]]);
  });
  it("wa uses WA_ORDER and hides empty groups", () => {
    expect(by(groupGuests(items, (i) => i.f, "wa"))).toEqual([["pending", ["c"]], ["failed", ["b"]], ["sent", ["a"]]]);
  });
  it("category and opened", () => {
    expect(by(groupGuests(items, (i) => i.f, "category"))).toEqual([["kudus", ["a", "b"]], ["wonogiri", ["c"]]]);
    expect(by(groupGuests(items, (i) => i.f, "opened"))).toEqual([["unopened", ["a", "c"]], ["opened", ["b"]]]);
  });
});

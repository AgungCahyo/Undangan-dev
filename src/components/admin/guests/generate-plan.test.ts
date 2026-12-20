import { describe, expect, it } from "vitest";
import { planGenerate } from "./generate-plan";

const none = {};

describe("planGenerate", () => {
  it("reports unreadable lines", () => {
    const p = planGenerate("Andi, 0812\nBudi", "kudus", none, []);
    expect(p.invalid).toEqual(["Andi, 0812"]);
  });

  it("returns empty names for blank input", () => {
    const p = planGenerate("  \n\n", "kudus", none, []);
    expect(p.names).toEqual([]);
    expect(p.invalid).toEqual([]);
  });

  it("flags a name saved under another category as a clash", () => {
    const existing = { Budi: { category: "wonogiri" }, Siti: { category: "kudus" } };
    const p = planGenerate("Budi\nSiti\nCici", "kudus", existing, []);
    expect(p.clashes).toEqual(["Budi"]);
  });

  it("does not clash when category matches, and treats unknown DB category as kudus", () => {
    expect(planGenerate("Budi", "wonogiri", { Budi: { category: "wonogiri" } }, []).clashes).toEqual([]);
    expect(planGenerate("Budi", "kudus", { Budi: { category: "???" } }, []).clashes).toEqual([]);
    expect(planGenerate("Budi", "wonogiri", { Budi: { category: null } }, []).clashes).toEqual(["Budi"]);
  });

  it("looks clashes and fresh slugs up by the encoded name", () => {
    const existing = { "Budi%20Santoso": { category: "wonogiri" } };
    const p = planGenerate("Budi Santoso\nAni & Ina", "kudus", existing, []);
    expect(p.clashes).toEqual(["Budi Santoso"]);
    expect(p.freshSlugs).toEqual([encodeURIComponent("Ani & Ina")]);
  });

  it("treats only unsaved slugs as fresh", () => {
    const p = planGenerate("Budi\nSiti", "kudus", { Budi: { category: "kudus" } }, []);
    expect(p.freshSlugs).toEqual(["Siti"]);
  });

  it("skips contacts whose phone is already saved, keeps changed and new ones", () => {
    const saved = [
      { slug: "Budi", phone: "6281234567890" },
      { slug: "Siti", phone: "6281111111111" },
    ];
    const p = planGenerate(
      "Budi, 0812-3456-7890\nSiti, 0813-4567-8901\nCici, 0814-5678-9012\nDedi",
      "kudus",
      none,
      saved,
    );
    expect(p.contacts).toEqual([
      { slug: "Siti", phone: "6281345678901" },
      { slug: "Cici", phone: "6281456789012" },
    ]);
  });

  it("merges duplicate lines into one guest", () => {
    const p = planGenerate("Budi\nBudi, 0812-3456-7890", "kudus", none, []);
    expect(p.names).toEqual(["Budi"]);
    expect(p.contacts).toEqual([{ slug: "Budi", phone: "6281234567890" }]);
  });
});

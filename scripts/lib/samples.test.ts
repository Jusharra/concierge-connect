import { describe, expect, it } from "vitest";
import { shouldAddSamples } from "./samples";
import samples from "../seed-data/sample-listings.json";

describe("placeholder listings", () => {
  it("never appear on a production build, even if asked for", () => {
    expect(shouldAddSamples({ CONTEXT: "production" })).toBe(false);
    expect(shouldAddSamples({ CONTEXT: "production", SHOW_SAMPLE_LISTINGS: "1" })).toBe(false);
    expect(shouldAddSamples({})).toBe(false);
  });
  it("appear on previews", () => {
    expect(shouldAddSamples({ CONTEXT: "deploy-preview" })).toBe(true);
    expect(shouldAddSamples({ SHOW_SAMPLE_LISTINGS: "1" })).toBe(true);
  });
  it("cover every category with 2 or 3 clearly labelled entries", () => {
    const byCategory = new Map<string, number>();
    for (const s of samples) {
      expect(s.name.startsWith("Coming Soon:")).toBe(true);
      expect(s.sample).toBe(true);
      byCategory.set(s.categorySlug, (byCategory.get(s.categorySlug) ?? 0) + 1);
    }
    expect(byCategory.size).toBe(6);
    for (const n of byCategory.values()) expect(n === 2 || n === 3).toBe(true);
  });
});

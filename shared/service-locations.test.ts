import { describe, expect, it } from "vitest";
import { AIRPARK_MARKETS, SERVICE_LOCATIONS, inLocation, listingsForPage } from "./service-locations";
import type { ListingData } from "./data-types";
import samples from "../scripts/seed-data/sample-listings.json";

const listing = (categorySlug: string, markets: string[], extra: Partial<ListingData> = {}): ListingData =>
  ({ slug: markets.join("-"), categorySlug, markets, ...extra }) as ListingData;
const find = (category: string, name: string) => SERVICE_LOCATIONS[category].find((l) => l.name === name)!;

describe("service locations", () => {
  it("has the locations that were asked for", () => {
    expect(Object.fromEntries(Object.entries(SERVICE_LOCATIONS).map(([k, v]) => [k, v.length]))).toEqual({
      "private-air": 10, yachts: 10, "exotic-cars": 11, "business-acquisitions": 11, "private-islands": 4, properties: 21,
    });
    for (const name of AIRPARK_MARKETS) expect(find("private-air", name)).toBeTruthy();
  });

  it("counts a featured city toward its state", () => {
    const home = listing("properties", ["Baton Rouge"]);
    expect(inLocation(home, find("properties", "Baton Rouge"))).toBe(true);
    expect(inLocation(home, find("properties", "Louisiana"))).toBe(true);
    expect(inLocation(home, find("properties", "Ohio"))).toBe(false);
  });

  it("shows airpark homes on the aircraft page, but no other homes", () => {
    const all = [listing("properties", ["Ocala, FL"]), listing("properties", ["Dayton"]), listing("private-air", ["Austin"])];
    expect(listingsForPage("private-air", all).map((l) => l.slug)).toEqual(["Ocala, FL", "Austin"]);
    expect(listingsForPage("properties", all)).toHaveLength(2);
  });

  it("puts real listings first, newest first, ahead of placeholders", () => {
    const all = [
      listing("yachts", ["Miami"], { slug: "placeholder", sample: true }),
      listing("yachts", ["Miami"], { slug: "old", createdAt: "2026-01-01" }),
      listing("yachts", ["Miami"], { slug: "new", createdAt: "2026-12-01" }),
    ];
    expect(listingsForPage("yachts", all).map((l) => l.slug)).toEqual(["new", "old", "placeholder"]);
  });

  it("places every Coming Soon card in a listed location", () => {
    for (const s of samples as unknown as ListingData[]) {
      const hit = SERVICE_LOCATIONS[s.categorySlug].some((l) => inLocation(s, l));
      expect([s.slug, hit]).toEqual([s.slug, true]);
      expect(s.region).toBe(s.markets![0]);
    }
  });
});

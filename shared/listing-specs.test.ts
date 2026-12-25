import { describe, expect, it } from "vitest";
import { parseHighlights } from "./listing-specs";

const lines = ["Length: 90 ft", "Condition: Excellent", "Rule: No smoking", "Captain included", "Cabins:", "Check-in: 4:00 pm"];

describe("listing specs", () => {
  it("places condition by the sale price and rules under the rental rate", () => {
    const out = parseHighlights(lines, { salePrice: true, rentalRate: true });
    expect(out.condition).toBe("Excellent");
    expect(out.rules).toEqual(["No smoking"]);
    expect(out.specs).toEqual([{ label: "Length", value: "90 ft" }, { label: "Check-in", value: "4:00 pm" }]);
    expect(out.extras).toEqual(["Captain included"]);
  });

  it("keeps them in the list when there is no price to sit beside, and drops blank labels", () => {
    const out = parseHighlights(lines, { salePrice: false, rentalRate: false });
    expect(out.specs.map((s) => s.label)).toEqual(["Length", "Condition", "Rule", "Check-in"]);
  });
});

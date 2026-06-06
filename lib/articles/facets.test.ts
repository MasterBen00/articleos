import { describe, expect, it } from "vitest";
import { sortFacets } from "./facets";

describe("sortFacets", () => {
  it("orders by count descending, then name ascending", () => {
    const result = sortFacets([
      { name: "react", count: 2 },
      { name: "ai", count: 5 },
      { name: "zig", count: 2 },
    ]);
    expect(result.map((f) => f.name)).toEqual(["ai", "react", "zig"]);
  });

  it("drops blank names", () => {
    const result = sortFacets([
      { name: "", count: 9 },
      { name: "  ", count: 9 },
      { name: "go", count: 1 },
    ]);
    expect(result.map((f) => f.name)).toEqual(["go"]);
  });
});

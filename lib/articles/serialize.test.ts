import { describe, expect, it } from "vitest";
import { filtersToSearchParams } from "./serialize";
import { parseLibraryFilters } from "./filters";

describe("filtersToSearchParams", () => {
  it("omits defaults", () => {
    expect(filtersToSearchParams(parseLibraryFilters({}))).toBe("");
  });

  it("serializes active filters", () => {
    const f = parseLibraryFilters({
      q: "rust",
      status: "unread",
      view: "favorites",
      sort: "most-read",
    });
    const qs = filtersToSearchParams(f);
    expect(qs).toContain("q=rust");
    expect(qs).toContain("status=unread");
    expect(qs).toContain("view=favorites");
    expect(qs).toContain("sort=most-read");
  });

  it("round-trips through parseLibraryFilters", () => {
    const original = parseLibraryFilters({ category: "News", tag: "ai" });
    const qs = filtersToSearchParams(original);
    const params = Object.fromEntries(new URLSearchParams(qs));
    expect(parseLibraryFilters(params)).toEqual(original);
  });
});

import { describe, expect, it } from "vitest";
import { parseDigestFilters, DEFAULT_DIGEST_FILTERS } from "./filters";

describe("parseDigestFilters", () => {
  it("defaults to unread / 7 days / no facets", () => {
    expect(parseDigestFilters({})).toEqual(DEFAULT_DIGEST_FILTERS);
  });

  it("clamps days to a sane range", () => {
    expect(parseDigestFilters({ days: "0" }).days).toBe(1);
    expect(parseDigestFilters({ days: "9999" }).days).toBe(365);
    expect(parseDigestFilters({ days: "30" }).days).toBe(30);
    expect(parseDigestFilters({ days: "nonsense" }).days).toBe(7);
  });

  it("accepts valid scopes and rejects others", () => {
    expect(parseDigestFilters({ scope: "favorites" }).scope).toBe("favorites");
    expect(parseDigestFilters({ scope: "all" }).scope).toBe("all");
    expect(parseDigestFilters({ scope: "bogus" }).scope).toBe("unread");
  });

  it("reads category / tag / source", () => {
    const f = parseDigestFilters({
      category: "News",
      tag: "ai",
      source: "The Verge",
    });
    expect(f).toMatchObject({ category: "News", tag: "ai", source: "The Verge" });
  });
});

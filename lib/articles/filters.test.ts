import { describe, it, expect } from "vitest";
import { parseLibraryFilters, hasActiveFilters } from "./filters";

describe("parseLibraryFilters", () => {
  it("defaults to all/newest with nothing set", () => {
    const f = parseLibraryFilters({});
    expect(f).toEqual({
      q: null,
      status: null,
      category: null,
      tag: null,
      source: null,
      feed: null,
      view: "all",
      sort: "newest",
    });
  });

  it("parses and treats a source filter as active", () => {
    const f = parseLibraryFilters({ source: "Hacker News" });
    expect(f.source).toBe("Hacker News");
    expect(hasActiveFilters(f)).toBe(true);
  });

  it("parses the trash view", () => {
    expect(parseLibraryFilters({ view: "trash" }).view).toBe("trash");
    expect(hasActiveFilters(parseLibraryFilters({ view: "trash" }))).toBe(true);
  });

  it("reads and trims values", () => {
    const f = parseLibraryFilters({
      q: "  hello ",
      status: "reading",
      category: "News",
      tag: "ai",
      view: "favorites",
      sort: "most-read",
    });
    expect(f.q).toBe("hello");
    expect(f.status).toBe("reading");
    expect(f.view).toBe("favorites");
    expect(f.sort).toBe("most-read");
  });

  it("rejects invalid enums (falls back to defaults)", () => {
    const f = parseLibraryFilters({ status: "bogus", view: "nope", sort: "weird" });
    expect(f.status).toBeNull();
    expect(f.view).toBe("all");
    expect(f.sort).toBe("newest");
  });

  it("takes the first value of an array param", () => {
    expect(parseLibraryFilters({ q: ["a", "b"] }).q).toBe("a");
  });
});

describe("hasActiveFilters", () => {
  it("is false for the default view", () => {
    expect(hasActiveFilters(parseLibraryFilters({}))).toBe(false);
  });
  it("is true when searching or filtering", () => {
    expect(hasActiveFilters(parseLibraryFilters({ q: "x" }))).toBe(true);
    expect(hasActiveFilters(parseLibraryFilters({ view: "archive" }))).toBe(true);
    expect(hasActiveFilters(parseLibraryFilters({ status: "read" }))).toBe(true);
  });
});

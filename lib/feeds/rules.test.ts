import { describe, expect, it } from "vitest";
import { parseKeywords, matchesFeedRules } from "./rules";

describe("parseKeywords", () => {
  it("splits, trims, lowercases, and drops blanks", () => {
    expect(parseKeywords(" AI, ,  Rust ,go ")).toEqual(["ai", "rust", "go"]);
  });
  it("returns [] for null/empty", () => {
    expect(parseKeywords(null)).toEqual([]);
    expect(parseKeywords("   ")).toEqual([]);
  });
});

describe("matchesFeedRules", () => {
  it("keeps everything with no rules", () => {
    expect(matchesFeedRules("Anything", {})).toBe(true);
  });

  it("requires at least one include keyword when includes are set", () => {
    const rules = { include: "rust, go" };
    expect(matchesFeedRules("Learning Rust today", rules)).toBe(true);
    expect(matchesFeedRules("A python post", rules)).toBe(false);
  });

  it("rejects titles matching an exclude keyword", () => {
    const rules = { exclude: "sponsored, ad" };
    expect(matchesFeedRules("Sponsored: buy now", rules)).toBe(false);
    expect(matchesFeedRules("A real article", rules)).toBe(true);
  });

  it("applies excludes even when an include also matches", () => {
    const rules = { include: "rust", exclude: "sponsored" };
    expect(matchesFeedRules("Sponsored Rust course", rules)).toBe(false);
  });
});

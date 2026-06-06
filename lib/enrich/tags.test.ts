import { describe, it, expect } from "vitest";
import { buildTagPrompt, parseTags } from "./tags";

describe("buildTagPrompt", () => {
  it("includes the title and asks for JSON", () => {
    const msgs = buildTagPrompt({ title: "My Title", text: "body" });
    expect(msgs[0].role).toBe("system");
    expect(msgs[0].content).toMatch(/JSON array/i);
    expect(msgs[1].content).toContain("My Title");
  });
});

describe("parseTags", () => {
  it("parses a JSON array", () => {
    expect(parseTags('["AI","Startups"]')).toEqual(["ai", "startups"]);
  });

  it("parses a fenced block and lowercases/dedupes", () => {
    expect(parseTags('```json\n["AI","ai","Web Dev"]\n```')).toEqual([
      "ai",
      "web dev",
    ]);
  });

  it("caps at 6 tags", () => {
    const many = JSON.stringify(["a", "b", "c", "d", "e", "f", "g", "h"]);
    expect(parseTags(many)).toHaveLength(6);
  });

  it("falls back to comma-separated text", () => {
    expect(parseTags("ai, startups, web")).toEqual(["ai", "startups", "web"]);
  });

  it("returns empty for junk", () => {
    expect(parseTags("")).toEqual([]);
  });
});

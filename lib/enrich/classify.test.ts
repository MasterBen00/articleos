import { describe, it, expect } from "vitest";
import { buildClassifyPrompt, parseCategory, CATEGORIES } from "./classify";

describe("buildClassifyPrompt", () => {
  it("lists the categories and the title", () => {
    const msgs = buildClassifyPrompt({ title: "T", text: "b" });
    expect(msgs[0].content).toContain("Tutorial");
    expect(msgs[1].content).toContain("T");
  });
});

describe("parseCategory", () => {
  it("matches a known category case-insensitively", () => {
    expect(parseCategory("Tutorial")).toBe("Tutorial");
    expect(parseCategory("this is news")).toBe("News");
  });

  it("tolerates extra words around the category", () => {
    expect(parseCategory("Category: Research.")).toBe("Research");
  });

  it("defaults to Other for unknown output", () => {
    expect(parseCategory("banana")).toBe("Other");
    expect(parseCategory("")).toBe("Other");
  });

  it("only ever returns an allowed category", () => {
    expect(CATEGORIES).toContain(parseCategory("whatever"));
  });
});

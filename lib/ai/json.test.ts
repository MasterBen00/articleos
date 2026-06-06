import { describe, it, expect } from "vitest";
import { extractJson } from "./json";

describe("extractJson", () => {
  it("parses a bare JSON array", () => {
    expect(extractJson('["a","b"]')).toEqual(["a", "b"]);
  });

  it("parses a bare JSON object", () => {
    expect(extractJson('{"x":1}')).toEqual({ x: 1 });
  });

  it("extracts from a ```json fenced block", () => {
    const text = 'Sure!\n```json\n["x", "y"]\n```\nHope that helps.';
    expect(extractJson(text)).toEqual(["x", "y"]);
  });

  it("extracts JSON embedded in prose", () => {
    expect(extractJson('Here are the tags: ["one","two"] done')).toEqual([
      "one",
      "two",
    ]);
  });

  it("returns null when there is no JSON", () => {
    expect(extractJson("no json here")).toBeNull();
    expect(extractJson("")).toBeNull();
  });
});

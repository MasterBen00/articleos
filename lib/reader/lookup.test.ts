import { describe, expect, it } from "vitest";
import { defineUrl, translateUrl } from "./lookup";

describe("defineUrl", () => {
  it("builds a dictionary URL for the first word, lowercased + encoded", () => {
    expect(defineUrl("Serendipity")).toBe(
      "https://www.merriam-webster.com/dictionary/serendipity",
    );
    expect(defineUrl("  Café terms ")).toBe(
      "https://www.merriam-webster.com/dictionary/caf%C3%A9",
    );
  });

  it("returns null for empty selection", () => {
    expect(defineUrl("   ")).toBeNull();
  });
});

describe("translateUrl", () => {
  it("builds a Google Translate URL with the text encoded", () => {
    const url = translateUrl("hola mundo");
    expect(url).toContain("translate.google.com");
    expect(url).toContain("hola%20mundo");
  });

  it("returns null for empty selection", () => {
    expect(translateUrl("")).toBeNull();
  });
});

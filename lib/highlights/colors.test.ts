import { describe, expect, it } from "vitest";
import {
  DEFAULT_HIGHLIGHT_COLOR,
  HIGHLIGHT_COLORS,
  highlightMarkClass,
  normalizeHighlightColor,
} from "./colors";

describe("normalizeHighlightColor", () => {
  it("keeps known colors", () => {
    for (const color of HIGHLIGHT_COLORS) {
      expect(normalizeHighlightColor(color)).toBe(color);
    }
  });

  it("falls back to the default for unknown / empty input", () => {
    expect(normalizeHighlightColor("chartreuse")).toBe(DEFAULT_HIGHLIGHT_COLOR);
    expect(normalizeHighlightColor(null)).toBe(DEFAULT_HIGHLIGHT_COLOR);
    expect(normalizeHighlightColor(undefined)).toBe(DEFAULT_HIGHLIGHT_COLOR);
  });
});

describe("highlightMarkClass", () => {
  it("returns a non-empty class string per color", () => {
    for (const color of HIGHLIGHT_COLORS) {
      expect(highlightMarkClass(color).length).toBeGreaterThan(0);
    }
  });

  it("normalizes unknown colors before mapping", () => {
    expect(highlightMarkClass("bogus")).toBe(
      highlightMarkClass(DEFAULT_HIGHLIGHT_COLOR),
    );
  });
});

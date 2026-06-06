import { describe, expect, it } from "vitest";
import {
  DEFAULT_READER_PREFERENCES,
  normalizeReaderPreferences,
  readerStyleVars,
} from "./preferences";

describe("normalizeReaderPreferences", () => {
  it("returns defaults for empty / unknown input", () => {
    expect(normalizeReaderPreferences(null)).toEqual(DEFAULT_READER_PREFERENCES);
    expect(normalizeReaderPreferences({})).toEqual(DEFAULT_READER_PREFERENCES);
    expect(
      normalizeReaderPreferences({
        fontSize: "huge",
        lineHeight: 9,
        width: "infinite",
      }),
    ).toEqual(DEFAULT_READER_PREFERENCES);
  });

  it("keeps valid enumerated values", () => {
    expect(
      normalizeReaderPreferences({
        fontSize: "large",
        lineHeight: "relaxed",
        width: "wide",
        fontFamily: "serif",
        theme: "sepia",
      }),
    ).toEqual({
      fontSize: "large",
      lineHeight: "relaxed",
      width: "wide",
      fontFamily: "serif",
      theme: "sepia",
    });
  });

  it("fills only the missing fields", () => {
    expect(normalizeReaderPreferences({ fontSize: "small" })).toEqual({
      fontSize: "small",
      lineHeight: DEFAULT_READER_PREFERENCES.lineHeight,
      width: DEFAULT_READER_PREFERENCES.width,
      fontFamily: DEFAULT_READER_PREFERENCES.fontFamily,
      theme: DEFAULT_READER_PREFERENCES.theme,
    });
  });

  it("rejects invalid font family / theme", () => {
    const p = normalizeReaderPreferences({ fontFamily: "comic", theme: "neon" });
    expect(p.fontFamily).toBe(DEFAULT_READER_PREFERENCES.fontFamily);
    expect(p.theme).toBe(DEFAULT_READER_PREFERENCES.theme);
  });
});

describe("readerStyleVars", () => {
  it("maps preferences to CSS variables and a max width", () => {
    const vars = readerStyleVars({
      fontSize: "large",
      lineHeight: "relaxed",
      width: "wide",
      fontFamily: "serif",
      theme: "system",
    });
    expect(vars["--reader-font-size"]).toBeTruthy();
    expect(vars["--reader-line-height"]).toBeTruthy();
    expect(vars["--reader-font-family"]).toContain("serif");
    expect(vars.maxWidth).toBeTruthy();
  });

  it("the default medium width matches the historical reader column", () => {
    expect(readerStyleVars(DEFAULT_READER_PREFERENCES).maxWidth).toBe("42rem");
  });

  it("larger font size produces a larger rem value than smaller", () => {
    const small = Number.parseFloat(
      readerStyleVars({ ...DEFAULT_READER_PREFERENCES, fontSize: "small" })[
        "--reader-font-size"
      ],
    );
    const xlarge = Number.parseFloat(
      readerStyleVars({ ...DEFAULT_READER_PREFERENCES, fontSize: "x-large" })[
        "--reader-font-size"
      ],
    );
    expect(xlarge).toBeGreaterThan(small);
  });
});

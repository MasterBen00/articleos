/**
 * Reader preferences (Slice 15) — enumerated, per-user reading settings applied
 * server-side in the reader. Pure logic only; storage lives in `store.ts`.
 */

export type ReaderFontSize = "small" | "medium" | "large" | "x-large";
export type ReaderLineHeight = "compact" | "normal" | "relaxed";
export type ReaderWidth = "narrow" | "medium" | "wide";
export type ReaderFontFamily = "sans" | "serif" | "mono";
export type ReaderTheme = "system" | "sepia";

export interface ReaderPreferences {
  fontSize: ReaderFontSize;
  lineHeight: ReaderLineHeight;
  width: ReaderWidth;
  fontFamily: ReaderFontFamily;
  theme: ReaderTheme;
}

export const DEFAULT_READER_PREFERENCES: ReaderPreferences = {
  fontSize: "medium",
  lineHeight: "normal",
  width: "medium",
  fontFamily: "sans",
  theme: "system",
};

const FONT_SIZES: ReaderFontSize[] = ["small", "medium", "large", "x-large"];
const LINE_HEIGHTS: ReaderLineHeight[] = ["compact", "normal", "relaxed"];
const WIDTHS: ReaderWidth[] = ["narrow", "medium", "wide"];
const FONT_FAMILIES: ReaderFontFamily[] = ["sans", "serif", "mono"];
const THEMES: ReaderTheme[] = ["system", "sepia"];

// Font stacks; "sans"/"mono" reuse the app's loaded Geist vars, "serif" is a
// system serif stack (no extra webfont — zero budget, no layout shift).
const FONT_FAMILY_STACK: Record<ReaderFontFamily, string> = {
  sans: "var(--font-geist-sans), system-ui, sans-serif",
  serif: "Georgia, Cambria, 'Times New Roman', Times, serif",
  mono: "var(--font-geist-mono), ui-monospace, monospace",
};

// rem values; "medium" font / "normal" line height reproduce the historical look.
const FONT_SIZE_REM: Record<ReaderFontSize, string> = {
  small: "1rem",
  medium: "1.075rem",
  large: "1.2rem",
  "x-large": "1.35rem",
};
const LINE_HEIGHT_VALUE: Record<ReaderLineHeight, string> = {
  compact: "1.5",
  normal: "1.75",
  relaxed: "2",
};
const WIDTH_REM: Record<ReaderWidth, string> = {
  narrow: "36rem",
  medium: "42rem", // matches the historical max-w-2xl reader column
  wide: "48rem",
};

function pick<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return typeof value === "string" && (allowed as string[]).includes(value)
    ? (value as T)
    : fallback;
}

/** Validate/normalize arbitrary input into a complete preferences object. */
export function normalizeReaderPreferences(raw: unknown): ReaderPreferences {
  const obj = (raw ?? {}) as Record<string, unknown>;
  return {
    fontSize: pick(obj.fontSize, FONT_SIZES, DEFAULT_READER_PREFERENCES.fontSize),
    lineHeight: pick(
      obj.lineHeight,
      LINE_HEIGHTS,
      DEFAULT_READER_PREFERENCES.lineHeight,
    ),
    width: pick(obj.width, WIDTHS, DEFAULT_READER_PREFERENCES.width),
    fontFamily: pick(
      obj.fontFamily,
      FONT_FAMILIES,
      DEFAULT_READER_PREFERENCES.fontFamily,
    ),
    theme: pick(obj.theme, THEMES, DEFAULT_READER_PREFERENCES.theme),
  };
}

/** Map preferences to CSS variables consumed by `.article-content`, plus the
 * reader column `maxWidth`. */
export function readerStyleVars(prefs: ReaderPreferences): {
  "--reader-font-size": string;
  "--reader-line-height": string;
  "--reader-font-family": string;
  maxWidth: string;
} {
  return {
    "--reader-font-size": FONT_SIZE_REM[prefs.fontSize],
    "--reader-line-height": LINE_HEIGHT_VALUE[prefs.lineHeight],
    "--reader-font-family": FONT_FAMILY_STACK[prefs.fontFamily],
    maxWidth: WIDTH_REM[prefs.width],
  };
}

/** The CSS class for the reader's reading theme, or "" for the default. */
export function readerThemeClass(prefs: ReaderPreferences): string {
  return prefs.theme === "sepia" ? "reader-theme-sepia" : "";
}

export const READER_OPTIONS = {
  fontSize: FONT_SIZES,
  lineHeight: LINE_HEIGHTS,
  width: WIDTHS,
  fontFamily: FONT_FAMILIES,
  theme: THEMES,
} as const;

/** Highlight colors (Slice 16) — enumerated palette, validated server-side. */

export type HighlightColor = "yellow" | "green" | "blue" | "pink" | "purple";

export const HIGHLIGHT_COLORS: HighlightColor[] = [
  "yellow",
  "green",
  "blue",
  "pink",
  "purple",
];

export const DEFAULT_HIGHLIGHT_COLOR: HighlightColor = "yellow";

// Tailwind classes for the inline <mark> per color (light + dark).
const MARK_CLASS: Record<HighlightColor, string> = {
  yellow: "bg-amber-200/80 dark:bg-amber-400/30",
  green: "bg-emerald-200/80 dark:bg-emerald-400/30",
  blue: "bg-sky-200/80 dark:bg-sky-400/30",
  pink: "bg-pink-200/80 dark:bg-pink-400/30",
  purple: "bg-violet-200/80 dark:bg-violet-400/30",
};

// Solid swatch classes for pickers / panel chips.
const SWATCH_CLASS: Record<HighlightColor, string> = {
  yellow: "bg-amber-400",
  green: "bg-emerald-400",
  blue: "bg-sky-400",
  pink: "bg-pink-400",
  purple: "bg-violet-400",
};

export function normalizeHighlightColor(raw: unknown): HighlightColor {
  return typeof raw === "string" &&
    (HIGHLIGHT_COLORS as string[]).includes(raw)
    ? (raw as HighlightColor)
    : DEFAULT_HIGHLIGHT_COLOR;
}

/** Inline mark classes for a (possibly unknown) color. */
export function highlightMarkClass(color: unknown): string {
  return `rounded-sm px-0.5 ${MARK_CLASS[normalizeHighlightColor(color)]}`;
}

/** Solid swatch class for a (possibly unknown) color. */
export function highlightSwatchClass(color: unknown): string {
  return SWATCH_CLASS[normalizeHighlightColor(color)];
}

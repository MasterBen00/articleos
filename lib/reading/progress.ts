/**
 * Pure helpers for reading-behavior memory (no I/O, fully unit-testable).
 */

/** Max active seconds accepted in a single flush (anti-abuse ceiling). */
export const MAX_FLUSH_SECONDS = 120;

export type ReadingStatus = "unread" | "reading" | "read";

/** Scroll considered "read through" at/above this percentage. */
export const READ_THRESHOLD_PCT = 85;

/**
 * Percentage of the document scrolled through (0–100), based on how far the
 * bottom of the viewport has reached. If the whole document fits on screen,
 * it's fully read (100).
 */
export function computeScrollPct(
  scrollY: number,
  viewportH: number,
  docH: number,
): number {
  if (docH <= viewportH) return 100;
  const reached = scrollY + viewportH;
  const pct = (reached / docH) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function clampSeconds(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(MAX_FLUSH_SECONDS, Math.floor(n));
}

export function clampScrollPct(n: number): number {
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(100, Math.round(n));
}

export function deriveReadingStatus(input: {
  openCount: number;
  maxScrollPct: number;
}): ReadingStatus {
  if (input.openCount <= 0) return "unread";
  if (input.maxScrollPct >= READ_THRESHOLD_PCT) return "read";
  return "reading";
}

/**
 * Where to resume reading (Slice 10): the document fraction (0–1) to scroll to,
 * or null when we shouldn't auto-scroll (barely started, or essentially finished).
 */
export function resumeScrollTarget(maxScrollPct: number): number | null {
  if (!Number.isFinite(maxScrollPct)) return null;
  if (maxScrollPct < 5 || maxScrollPct > 95) return null;
  return maxScrollPct / 100;
}

/** Human-friendly reading time, e.g. 0 -> "—", 45 -> "45s", 200 -> "3m". */
export function formatReadTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "—";
  if (totalSeconds < 60) return `${Math.round(totalSeconds)}s`;
  return `${Math.round(totalSeconds / 60)}m`;
}

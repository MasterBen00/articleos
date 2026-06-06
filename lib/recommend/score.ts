/**
 * Pure scoring helpers for recommendations (no I/O, fully unit-testable).
 */

/** Cosine similarity in [-1, 1]; 0 if either vector is zero/empty/mismatched. */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

/** Weighted mean of equal-length vectors; null if no usable input. */
export function weightedMean(
  vectors: number[][],
  weights: number[],
): number[] | null {
  if (vectors.length === 0) return null;
  const dim = vectors[0].length;
  if (dim === 0) return null;

  const acc = new Array<number>(dim).fill(0);
  let totalW = 0;
  for (let i = 0; i < vectors.length; i++) {
    const v = vectors[i];
    const w = weights[i] ?? 0;
    if (v.length !== dim || w <= 0) continue;
    for (let d = 0; d < dim; d++) acc[d] += v[d] * w;
    totalW += w;
  }
  if (totalW === 0) return null;
  return acc.map((x) => x / totalW);
}

/**
 * How strongly the user engaged with an article, in [0, 1].
 * Blends scroll depth and time spent. 0 means "not engaged".
 */
export function engagementWeight(a: {
  openCount: number;
  maxScrollPct: number;
  totalReadSeconds: number;
}): number {
  if (a.openCount <= 0) return 0;
  const scroll = Math.max(0, Math.min(1, a.maxScrollPct / 100));
  const time = Math.max(0, Math.min(1, a.totalReadSeconds / 300));
  return Math.max(0, Math.min(1, 0.6 * scroll + 0.4 * time));
}

/** Normalize a source→weight map to 0..1 by the largest value. */
export function normalizeAffinity(raw: Map<string, number>): Map<string, number> {
  let max = 0;
  for (const v of raw.values()) if (v > max) max = v;
  const out = new Map<string, number>();
  if (max === 0) return out;
  for (const [k, v] of raw) out.set(k, v / max);
  return out;
}

/** Newer items score higher. index is the position in a newest-first list. */
export function recencyScore(index: number, total: number): number {
  if (total <= 1) return 1;
  return (total - 1 - index) / (total - 1);
}

export interface ScoreParts {
  /** Cosine-derived similarity mapped to [0,1], or null when unavailable. */
  sim: number | null;
  affinity: number; // 0..1
  recency: number; // 0..1
}

/** Blend the parts into a single score in [0,1]. */
export function blendScore(parts: ScoreParts): number {
  if (parts.sim != null) {
    return 0.6 * parts.sim + 0.25 * parts.affinity + 0.15 * parts.recency;
  }
  return 0.6 * parts.affinity + 0.4 * parts.recency;
}

/**
 * Recommendation feedback (Slice 17). `recFeedback` is "more" | "less" |
 * "hidden" | null.
 */

/** Candidates the user told us to hide or downvote are dropped from "For you". */
export function isFeedbackExcluded(feedback: string | null): boolean {
  return feedback === "hidden" || feedback === "less";
}

/** Extra taste-profile weight given to "more like this" articles. */
export function feedbackBoost(feedback: string | null): number {
  return feedback === "more" ? 1 : 0;
}

/** Pick a short, human reason explaining the recommendation. */
export function pickReason(
  parts: ScoreParts,
  source: string | null,
): string {
  const sim = parts.sim ?? 0;
  if (parts.sim != null && sim >= 0.65 && sim >= parts.affinity) {
    return "Similar to what you've read";
  }
  if (parts.affinity >= 0.5 && source) {
    return `From ${source}, which you read`;
  }
  return "Recently added";
}

import { describe, it, expect } from "vitest";
import {
  cosineSimilarity,
  weightedMean,
  engagementWeight,
  normalizeAffinity,
  recencyScore,
  blendScore,
  pickReason,
  isFeedbackExcluded,
  feedbackBoost,
} from "./score";

describe("isFeedbackExcluded", () => {
  it("excludes hidden and less, keeps more / null", () => {
    expect(isFeedbackExcluded("hidden")).toBe(true);
    expect(isFeedbackExcluded("less")).toBe(true);
    expect(isFeedbackExcluded("more")).toBe(false);
    expect(isFeedbackExcluded(null)).toBe(false);
  });
});

describe("feedbackBoost", () => {
  it("boosts 'more' and is zero otherwise", () => {
    expect(feedbackBoost("more")).toBeGreaterThan(0);
    expect(feedbackBoost("less")).toBe(0);
    expect(feedbackBoost(null)).toBe(0);
  });
});

describe("cosineSimilarity", () => {
  it("is 1 for identical direction", () => {
    expect(cosineSimilarity([1, 0], [2, 0])).toBeCloseTo(1);
  });
  it("is 0 for orthogonal vectors", () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
  });
  it("is -1 for opposite vectors", () => {
    expect(cosineSimilarity([1, 1], [-1, -1])).toBeCloseTo(-1);
  });
  it("guards zero/mismatched vectors", () => {
    expect(cosineSimilarity([0, 0], [1, 1])).toBe(0);
    expect(cosineSimilarity([1], [1, 2])).toBe(0);
    expect(cosineSimilarity([], [])).toBe(0);
  });
});

describe("weightedMean", () => {
  it("weights vectors", () => {
    expect(weightedMean([[0, 0], [10, 10]], [1, 3])).toEqual([7.5, 7.5]);
  });
  it("returns null with no positive weights", () => {
    expect(weightedMean([[1, 2]], [0])).toBeNull();
    expect(weightedMean([], [])).toBeNull();
  });
});

describe("engagementWeight", () => {
  it("is 0 when never opened", () => {
    expect(
      engagementWeight({ openCount: 0, maxScrollPct: 90, totalReadSeconds: 999 }),
    ).toBe(0);
  });
  it("rewards scroll and time, capped at 1", () => {
    const full = engagementWeight({
      openCount: 1,
      maxScrollPct: 100,
      totalReadSeconds: 600,
    });
    expect(full).toBeCloseTo(1);
    const partial = engagementWeight({
      openCount: 1,
      maxScrollPct: 50,
      totalReadSeconds: 0,
    });
    expect(partial).toBeCloseTo(0.3);
  });
});

describe("normalizeAffinity", () => {
  it("scales to the largest value", () => {
    const out = normalizeAffinity(new Map([["a", 2], ["b", 4]]));
    expect(out.get("a")).toBeCloseTo(0.5);
    expect(out.get("b")).toBeCloseTo(1);
  });
  it("is empty when all zero", () => {
    expect(normalizeAffinity(new Map([["a", 0]])).size).toBe(0);
  });
});

describe("recencyScore", () => {
  it("newest (index 0) is 1, oldest is 0", () => {
    expect(recencyScore(0, 3)).toBe(1);
    expect(recencyScore(2, 3)).toBe(0);
  });
  it("is 1 for a single item", () => {
    expect(recencyScore(0, 1)).toBe(1);
  });
});

describe("blendScore", () => {
  it("uses similarity weighting when sim is present", () => {
    expect(blendScore({ sim: 1, affinity: 0, recency: 0 })).toBeCloseTo(0.6);
  });
  it("falls back to affinity+recency without sim", () => {
    expect(blendScore({ sim: null, affinity: 1, recency: 0 })).toBeCloseTo(0.6);
    expect(blendScore({ sim: null, affinity: 0, recency: 1 })).toBeCloseTo(0.4);
  });
});

describe("pickReason", () => {
  it("prefers similarity when high", () => {
    expect(pickReason({ sim: 0.8, affinity: 0.2, recency: 0.1 }, "Site")).toMatch(
      /similar/i,
    );
  });
  it("uses source affinity when strong", () => {
    expect(
      pickReason({ sim: null, affinity: 0.7, recency: 0.1 }, "The Verge"),
    ).toMatch(/The Verge/);
  });
  it("defaults to recently added", () => {
    expect(pickReason({ sim: null, affinity: 0, recency: 1 }, null)).toMatch(
      /recently/i,
    );
  });
});

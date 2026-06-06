import { describe, it, expect } from "vitest";
import {
  computeScrollPct,
  clampSeconds,
  clampScrollPct,
  deriveReadingStatus,
  formatReadTime,
  resumeScrollTarget,
  MAX_FLUSH_SECONDS,
} from "./progress";

describe("computeScrollPct", () => {
  it("is 100 when the document fits in the viewport", () => {
    expect(computeScrollPct(0, 800, 600)).toBe(100);
    expect(computeScrollPct(0, 800, 800)).toBe(100);
  });
  it("is the bottom-of-viewport fraction for a tall document", () => {
    // viewport bottom at 1000 of a 2000 doc -> 50%
    expect(computeScrollPct(500, 500, 2000)).toBe(50);
  });
  it("is 100 at the very bottom", () => {
    expect(computeScrollPct(1500, 500, 2000)).toBe(100);
  });
  it("clamps out-of-range values into 0..100", () => {
    // viewport bottom above the document top -> 0
    expect(computeScrollPct(-600, 500, 2000)).toBe(0);
    expect(computeScrollPct(99999, 500, 2000)).toBe(100);
  });
});

describe("clampSeconds", () => {
  it("floors negatives/NaN to 0", () => {
    expect(clampSeconds(-5)).toBe(0);
    expect(clampSeconds(NaN)).toBe(0);
  });
  it("caps at the anti-abuse ceiling", () => {
    expect(clampSeconds(99999)).toBe(MAX_FLUSH_SECONDS);
  });
  it("floors fractional seconds", () => {
    expect(clampSeconds(12.9)).toBe(12);
  });
});

describe("clampScrollPct", () => {
  it("bounds to 0..100", () => {
    expect(clampScrollPct(-3)).toBe(0);
    expect(clampScrollPct(250)).toBe(100);
    expect(clampScrollPct(73.4)).toBe(73);
  });
});

describe("deriveReadingStatus", () => {
  it("unread before any open", () => {
    expect(deriveReadingStatus({ openCount: 0, maxScrollPct: 0 })).toBe("unread");
  });
  it("reading when opened but not scrolled through", () => {
    expect(deriveReadingStatus({ openCount: 1, maxScrollPct: 40 })).toBe("reading");
  });
  it("read once scrolled past the threshold", () => {
    expect(deriveReadingStatus({ openCount: 1, maxScrollPct: 85 })).toBe("read");
    expect(deriveReadingStatus({ openCount: 3, maxScrollPct: 100 })).toBe("read");
  });
});

describe("resumeScrollTarget", () => {
  it("returns null when barely started or essentially finished", () => {
    expect(resumeScrollTarget(0)).toBeNull();
    expect(resumeScrollTarget(4)).toBeNull();
    expect(resumeScrollTarget(96)).toBeNull();
    expect(resumeScrollTarget(NaN)).toBeNull();
  });
  it("returns the fraction in the resumable range", () => {
    expect(resumeScrollTarget(50)).toBeCloseTo(0.5);
    expect(resumeScrollTarget(90)).toBeCloseTo(0.9);
  });
});

describe("formatReadTime", () => {
  it("shows a dash for zero", () => {
    expect(formatReadTime(0)).toBe("—");
  });
  it("shows seconds under a minute", () => {
    expect(formatReadTime(45)).toBe("45s");
  });
  it("shows minutes at/above a minute", () => {
    expect(formatReadTime(200)).toBe("3m");
  });
});

import { describe, it, expect } from "vitest";
import { fillDailyCounts } from "./activity";

describe("fillDailyCounts", () => {
  it("returns `days` entries ending at today, oldest first", () => {
    const out = fillDailyCounts([], 14, "2026-06-06");
    expect(out).toHaveLength(14);
    expect(out[0].date).toBe("2026-05-24");
    expect(out[13].date).toBe("2026-06-06");
    expect(out.every((d) => d.count === 0)).toBe(true);
  });

  it("fills known counts and zero-fills gaps", () => {
    const out = fillDailyCounts(
      [
        { date: "2026-06-06", count: 3 },
        { date: "2026-06-04", count: 1 },
      ],
      14,
      "2026-06-06",
    );
    const byDate = Object.fromEntries(out.map((d) => [d.date, d.count]));
    expect(byDate["2026-06-06"]).toBe(3);
    expect(byDate["2026-06-04"]).toBe(1);
    expect(byDate["2026-06-05"]).toBe(0);
  });

  it("ignores counts outside the window", () => {
    const out = fillDailyCounts([{ date: "2020-01-01", count: 9 }], 7, "2026-06-06");
    expect(out.reduce((s, d) => s + d.count, 0)).toBe(0);
  });
});

import { describe, expect, it } from "vitest";
import { chunkForSpeech } from "./speech";

describe("chunkForSpeech", () => {
  it("returns [] for empty text", () => {
    expect(chunkForSpeech("")).toEqual([]);
    expect(chunkForSpeech("   ")).toEqual([]);
  });

  it("keeps short text as a single chunk", () => {
    expect(chunkForSpeech("Hello world.")).toEqual(["Hello world."]);
  });

  it("splits on sentence boundaries and never exceeds maxLen", () => {
    const text = "One sentence here. Two sentence here. Three sentence here.";
    const chunks = chunkForSpeech(text, 25);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(25);
    // No content lost.
    expect(chunks.join(" ").replace(/\s+/g, " ")).toContain("Three sentence here.");
  });

  it("splits a single over-long sentence by words", () => {
    const long = "word ".repeat(50).trim(); // ~249 chars, no sentence breaks
    const chunks = chunkForSpeech(long, 40);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(40);
  });
});

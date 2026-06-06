import { describe, it, expect } from "vitest";
import { truncateForModel, buildSummaryMessages } from "./summarize";

describe("truncateForModel", () => {
  it("leaves short text unchanged", () => {
    expect(truncateForModel("short text", 100)).toBe("short text");
  });

  it("truncates long text on a word boundary with an ellipsis", () => {
    const text = "word ".repeat(100).trim(); // 100 words
    const out = truncateForModel(text, 20);
    expect(out.length).toBeLessThanOrEqual(21);
    expect(out.endsWith("…")).toBe(true);
    expect(out).not.toMatch(/wor…$/); // not cut mid-word
  });
});

describe("buildSummaryMessages", () => {
  it("includes a system prompt and the title + body", () => {
    const msgs = buildSummaryMessages({
      title: "My Title",
      text: "The body content.",
    });
    expect(msgs[0].role).toBe("system");
    expect(msgs[1].role).toBe("user");
    expect(msgs[1].content).toContain("My Title");
    expect(msgs[1].content).toContain("The body content.");
  });

  it("falls back to 'Untitled' when no title", () => {
    const msgs = buildSummaryMessages({ title: null, text: "body" });
    expect(msgs[1].content).toContain("Untitled");
  });
});

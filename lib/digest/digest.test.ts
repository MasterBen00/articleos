import { describe, it, expect } from "vitest";
import { buildDigestPrompt, type DigestItem } from "./prompt";

const items: DigestItem[] = [
  {
    id: "1",
    title: "Rust async internals",
    source: "blog.rs",
    summary: "How futures are polled.",
    category: "Tutorial",
    tags: ["rust"],
  },
  {
    id: "2",
    title: "Market wrap",
    source: "news.co",
    summary: null,
    category: null,
    tags: null,
  },
];

describe("buildDigestPrompt", () => {
  it("includes each title, source, category, and summary", () => {
    const msgs = buildDigestPrompt(items);
    expect(msgs[0].role).toBe("system");
    expect(msgs[1].content).toContain("Rust async internals");
    expect(msgs[1].content).toContain("blog.rs");
    expect(msgs[1].content).toContain("[Tutorial]");
    expect(msgs[1].content).toContain("How futures are polled.");
    expect(msgs[1].content).toContain("Market wrap");
  });

  it("handles items with no summary/category", () => {
    const msgs = buildDigestPrompt([items[1]]);
    expect(msgs[1].content).toContain("Market wrap");
    expect(msgs[1].content).not.toContain("[");
  });
});

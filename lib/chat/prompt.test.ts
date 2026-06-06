import { describe, it, expect } from "vitest";
import { buildChatPrompt } from "./prompt";

describe("buildChatPrompt", () => {
  const contexts = [
    { id: "1", title: "Rust Async", source: "blog.rs", snippet: "Futures are polled." },
    { id: "2", title: "GC Basics", source: "news.co", snippet: "Mark and sweep." },
  ];

  it("includes the question and numbered sources", () => {
    const msgs = buildChatPrompt("How does async work?", contexts);
    expect(msgs[0].role).toBe("system");
    expect(msgs[0].content).toMatch(/cite/i);
    expect(msgs[1].content).toContain("How does async work?");
    expect(msgs[1].content).toContain("[1] Rust Async (blog.rs): Futures are polled.");
    expect(msgs[1].content).toContain("[2] GC Basics");
  });

  it("instructs to use only the sources", () => {
    const msgs = buildChatPrompt("q", contexts);
    expect(msgs[0].content).toMatch(/only/i);
  });
});

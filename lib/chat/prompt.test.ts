import { describe, expect, it } from "vitest";
import { buildChatPrompt } from "./prompt";

describe("buildChatPrompt", () => {
  const contexts = [
    { id: "1", title: "Rust Async", source: "blog.rs", snippet: "Futures are polled." },
    { id: "2", title: "GC Basics", source: "news.co", snippet: "Mark and sweep." },
  ];

  it("includes the question and numbered sources", () => {
    const messages = buildChatPrompt("How does async work?", contexts);
    expect(messages[0].role).toBe("system");
    expect(messages[0].content).toMatch(/cite/i);
    expect(messages[1].content).toContain("How does async work?");
    expect(messages[1].content).toContain(
      "[1] Rust Async (blog.rs): Futures are polled.",
    );
    expect(messages[1].content).toContain("[2] GC Basics");
  });

  it("instructs the model to use only the sources", () => {
    const messages = buildChatPrompt("q", contexts);
    expect(messages[0].content).toMatch(/only/i);
  });

  it("includes prior turns for follow-up questions", () => {
    const messages = buildChatPrompt("And what about memory?", contexts, [
      { question: "How does async work?", answer: "It polls futures." },
    ]);
    expect(messages[1].content).toContain("Conversation so far:");
    expect(messages[1].content).toContain("How does async work?");
    expect(messages[1].content).toContain("It polls futures.");
  });
});

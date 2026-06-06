import { describe, expect, it } from "vitest";
import { deriveConversationTitle } from "./title";

describe("deriveConversationTitle", () => {
  it("uses the question, trimmed and collapsed", () => {
    expect(deriveConversationTitle("  What did I read   about Rust? ")).toBe(
      "What did I read about Rust?",
    );
  });

  it("truncates long questions with an ellipsis", () => {
    const long = "a".repeat(120);
    const title = deriveConversationTitle(long);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title.endsWith("…")).toBe(true);
  });

  it("falls back to a default for empty input", () => {
    expect(deriveConversationTitle("")).toBe("New conversation");
    expect(deriveConversationTitle("   ")).toBe("New conversation");
  });
});

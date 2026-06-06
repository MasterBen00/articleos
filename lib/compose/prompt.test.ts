import { describe, expect, it } from "vitest";
import { buildComposePrompt, COMPOSE_KINDS, isComposeKind } from "./prompt";

const articles = [
  { title: "Rust ownership", text: "Ownership is about memory." },
  { title: "Go concurrency", text: "Goroutines are cheap." },
];

describe("isComposeKind", () => {
  it("recognizes valid kinds and rejects others", () => {
    for (const k of COMPOSE_KINDS) expect(isComposeKind(k)).toBe(true);
    expect(isComposeKind("nonsense")).toBe(false);
  });
});

describe("buildComposePrompt", () => {
  it("returns a system + user message including article content", () => {
    const messages = buildComposePrompt("synthesis", articles);
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe("system");
    expect(messages[1].content).toContain("Rust ownership");
    expect(messages[1].content).toContain("Goroutines are cheap.");
  });

  it("varies the instruction by kind", () => {
    const outline = buildComposePrompt("outline", articles)[0].content;
    const compare = buildComposePrompt("compare", articles)[0].content;
    expect(outline).not.toBe(compare);
  });
});

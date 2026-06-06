import { describe, expect, it } from "vitest";
import { highlightsToCsv, highlightsToMarkdown } from "./export";

const rows = [
  {
    articleTitle: "Rust, Async",
    articleUrl: "https://blog.rs/async",
    quote: 'He said "hello"',
    note: "great point",
    color: "yellow",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    articleTitle: "Rust, Async",
    articleUrl: "https://blog.rs/async",
    quote: "second quote",
    note: null,
    color: "green",
    createdAt: "2026-01-02T00:00:00.000Z",
  },
];

describe("highlightsToCsv", () => {
  it("emits a header and one row per highlight", () => {
    const csv = highlightsToCsv(rows);
    const lines = csv.trim().split("\n");
    expect(lines[0]).toContain("Quote");
    expect(lines).toHaveLength(3);
  });

  it("escapes commas, quotes, and wraps such fields", () => {
    const csv = highlightsToCsv(rows);
    // Title has a comma and quote has embedded quotes → both quoted, quotes doubled.
    expect(csv).toContain('"Rust, Async"');
    expect(csv).toContain('"He said ""hello"""');
  });
});

describe("highlightsToMarkdown", () => {
  it("groups highlights under their article heading", () => {
    const md = highlightsToMarkdown(rows);
    expect(md).toContain("## Rust, Async");
    // The article heading should appear once even with two highlights.
    expect(md.match(/## Rust, Async/g)).toHaveLength(1);
    expect(md).toContain("> He said \"hello\"");
    expect(md).toContain("second quote");
  });

  it("includes notes when present", () => {
    expect(highlightsToMarkdown(rows)).toContain("great point");
  });
});

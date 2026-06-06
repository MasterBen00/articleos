import { describe, expect, it } from "vitest";
import { articlesToCsv, articlesToMarkdown } from "./export";

const rows = [
  {
    title: "Rust, Async",
    url: "https://blog.rs/async",
    source: "blog.rs",
    category: "Programming",
    tags: ["rust", "async"],
    status: "read",
    summary: 'He said "hi"',
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    title: "Untitled?",
    url: "https://x.dev/p",
    source: "x.dev",
    category: null,
    tags: null,
    status: "unread",
    summary: null,
    createdAt: "2026-01-02T00:00:00.000Z",
  },
];

describe("articlesToCsv", () => {
  it("has a header and one row per article", () => {
    const lines = articlesToCsv(rows).trim().split("\n");
    expect(lines[0]).toContain("Title");
    expect(lines).toHaveLength(3);
  });

  it("escapes commas and quotes", () => {
    const csv = articlesToCsv(rows);
    expect(csv).toContain('"Rust, Async"');
    expect(csv).toContain('"He said ""hi"""');
  });

  it("joins tags safely", () => {
    expect(articlesToCsv(rows)).toContain("rust; async");
  });
});

describe("articlesToMarkdown", () => {
  it("lists each article with a link", () => {
    const md = articlesToMarkdown(rows);
    expect(md).toContain("# Library");
    expect(md).toContain("[Rust, Async](https://blog.rs/async)");
    expect(md).toContain("blog.rs");
  });
});

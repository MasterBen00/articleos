import { describe, expect, it } from "vitest";
import { decorateArticleHtml } from "./inline";

describe("decorateArticleHtml", () => {
  it("wraps matching quotes with mark tags", () => {
    const html = "<p>Hello world from ArticleOS.</p>";
    const output = decorateArticleHtml(html, [
      { id: "h1", quote: "world from" },
    ]);

    expect(output).toContain('data-inline-highlight="true"');
    expect(output).toContain('data-highlight-id="h1"');
    expect(output).toContain("<mark");
  });

  it("matches quotes across inline nodes", () => {
    const html = "<p>Hello <strong>world</strong> today.</p>";
    const output = decorateArticleHtml(html, [
      { id: "h2", quote: "Hello world today" },
    ]);

    expect(output).toContain('data-highlight-id="h2"');
  });
});

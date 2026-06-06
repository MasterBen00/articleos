import { describe, it, expect } from "vitest";
import { parseArticle } from "./extract";
import { IngestError } from "./errors";

const ARTICLE_HTML = `
<!DOCTYPE html>
<html>
  <head>
    <title>The Title Tag</title>
    <meta property="og:site_name" content="Example News" />
  </head>
  <body>
    <nav>nav junk that should be dropped</nav>
    <article>
      <h1>A Real Headline</h1>
      <p>${"This is a substantial paragraph of article body text. ".repeat(20)}</p>
      <p>${"A second paragraph with even more meaningful content to read. ".repeat(20)}</p>
    </article>
    <footer>footer junk</footer>
  </body>
</html>`;

describe("parseArticle", () => {
  it("extracts title, content, and a word count from real article HTML", () => {
    const result = parseArticle(ARTICLE_HTML, "https://example.com/post");

    expect(result.title).toBeTruthy();
    expect(result.contentHtml).toContain("A Real Headline");
    expect(result.contentHtml).toContain("substantial paragraph");
    expect(result.wordCount).toBeGreaterThan(50);
    expect(result.textContent).not.toContain("nav junk");
  });

  it("picks up the site name", () => {
    const result = parseArticle(ARTICLE_HTML, "https://example.com/post");
    expect(result.siteName).toBe("Example News");
  });

  it("throws IngestError when there is no readable content", () => {
    expect(() =>
      parseArticle("<html><body></body></html>", "https://example.com"),
    ).toThrow(IngestError);
  });
});

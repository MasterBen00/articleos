import { describe, it, expect } from "vitest";
import { sanitizeArticleHtml } from "./sanitize";

describe("sanitizeArticleHtml", () => {
  it("removes <script> tags and their contents", () => {
    const out = sanitizeArticleHtml(
      "<p>Hi</p><script>alert('xss')</script>",
    );
    expect(out).toContain("<p>Hi</p>");
    expect(out).not.toContain("script");
    expect(out).not.toContain("alert");
  });

  it("strips inline event handlers", () => {
    const out = sanitizeArticleHtml('<p onclick="steal()">Hi</p>');
    expect(out).not.toContain("onclick");
    expect(out).toContain("Hi");
  });

  it("drops javascript: links", () => {
    const out = sanitizeArticleHtml('<a href="javascript:alert(1)">x</a>');
    expect(out).not.toContain("javascript:");
  });

  it("keeps safe anchors and adds rel/target", () => {
    const out = sanitizeArticleHtml('<a href="https://example.com">link</a>');
    expect(out).toContain('href="https://example.com"');
    expect(out).toContain('rel="noopener noreferrer nofollow"');
    expect(out).toContain('target="_blank"');
  });

  it("preserves typographic article tags", () => {
    const html =
      "<h2>Title</h2><p>Para</p><ul><li>one</li></ul><blockquote>q</blockquote>";
    const out = sanitizeArticleHtml(html);
    expect(out).toContain("<h2>Title</h2>");
    expect(out).toContain("<ul><li>one</li></ul>");
    expect(out).toContain("<blockquote>q</blockquote>");
  });

  it("removes iframes", () => {
    const out = sanitizeArticleHtml('<iframe src="https://evil"></iframe><p>ok</p>');
    expect(out).not.toContain("iframe");
    expect(out).toContain("<p>ok</p>");
  });
});

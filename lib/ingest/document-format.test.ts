import { describe, expect, it } from "vitest";
import { textToParagraphHtml, cleanTitle } from "./document-format";

describe("textToParagraphHtml", () => {
  it("wraps blank-line-separated blocks in <p> and escapes HTML", () => {
    const html = textToParagraphHtml("First para.\n\nSecond <b>para</b>.");
    expect(html).toBe("<p>First para.</p>\n<p>Second &lt;b&gt;para&lt;/b&gt;.</p>");
  });

  it("collapses single newlines within a paragraph to spaces", () => {
    expect(textToParagraphHtml("line one\nline two")).toBe(
      "<p>line one line two</p>",
    );
  });

  it("returns empty string for blank input", () => {
    expect(textToParagraphHtml("   \n\n  ")).toBe("");
  });
});

describe("cleanTitle", () => {
  it("strips a file extension and trims", () => {
    expect(cleanTitle("My Report.pdf")).toBe("My Report");
    expect(cleanTitle("  book.epub ")).toBe("book");
  });

  it("falls back to a default for empty input", () => {
    expect(cleanTitle("")).toBe("Untitled document");
  });
});

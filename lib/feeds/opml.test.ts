import { describe, it, expect } from "vitest";
import { buildOpml, parseOpml } from "./opml";

describe("OPML", () => {
  it("builds OPML with an outline per feed", () => {
    const xml = buildOpml([
      { url: "https://a.com/feed", title: "A Blog" },
      { url: "https://b.com/rss", title: null },
    ]);
    expect(xml).toContain('xmlUrl="https://a.com/feed"');
    expect(xml).toContain('text="A Blog"');
    // null title falls back to the url
    expect(xml).toContain('text="https://b.com/rss"');
  });

  it("escapes special characters", () => {
    const xml = buildOpml([{ url: "https://x.com/feed?a=1&b=2", title: "A & B" }]);
    expect(xml).toContain("a=1&amp;b=2");
    expect(xml).toContain("A &amp; B");
  });

  it("parses OPML, finding nested outlines with xmlUrl", () => {
    const xml = `<?xml version="1.0"?><opml version="2.0"><body>
      <outline text="Tech"><outline text="A" xmlUrl="https://a.com/feed"/></outline>
      <outline title="B" xmlUrl="https://b.com/rss"/>
      <outline text="no-url-folder"/>
    </body></opml>`;
    const feeds = parseOpml(xml);
    expect(feeds).toHaveLength(2);
    expect(feeds[0]).toEqual({ url: "https://a.com/feed", title: "A" });
    expect(feeds[1]).toEqual({ url: "https://b.com/rss", title: "B" });
  });

  it("round-trips build -> parse", () => {
    const input = [
      { url: "https://a.com/feed", title: "A Blog" },
      { url: "https://b.com/rss", title: "B" },
    ];
    const parsed = parseOpml(buildOpml(input));
    expect(parsed).toEqual(input);
  });

  it("returns [] for junk", () => {
    expect(parseOpml("not xml")).toEqual([]);
  });
});

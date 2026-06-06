import { describe, it, expect } from "vitest";
import { parseFeed, feedItemToArticleValues, normalizeFeedUrl } from "./parse";

const RSS = `<?xml version="1.0"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Example Blog</title>
    <item>
      <title>First Post</title>
      <link>https://example.com/first</link>
      <pubDate>Wed, 01 Jan 2025 12:00:00 GMT</pubDate>
      <description>A short summary.</description>
      <content:encoded><![CDATA[<p>Full <b>content</b> here.</p><script>alert(1)</script>]]></content:encoded>
    </item>
    <item>
      <title>Second Post</title>
      <link>https://example.com/second</link>
      <description>Another summary.</description>
    </item>
  </channel>
</rss>`;

const ATOM = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Atom Example</title>
  <entry>
    <title>Atom Entry</title>
    <link href="https://atom.example.com/entry1"/>
    <updated>2025-02-02T18:30:00Z</updated>
    <summary>Atom summary text.</summary>
    <content type="html">&lt;p&gt;Atom body&lt;/p&gt;</content>
  </entry>
</feed>`;

describe("parseFeed", () => {
  it("parses RSS 2.0 with content:encoded and dates", async () => {
    const feed = await parseFeed(RSS);
    expect(feed.title).toBe("Example Blog");
    expect(feed.items).toHaveLength(2);
    const first = feed.items[0];
    expect(first.title).toBe("First Post");
    expect(first.link).toBe("https://example.com/first");
    expect(first.content).toContain("Full");
    expect(first.summary).toBe("A short summary.");
    expect(first.publishedAt).toBeInstanceOf(Date);
  });

  it("parses Atom feeds", async () => {
    const feed = await parseFeed(ATOM);
    expect(feed.title).toBe("Atom Example");
    expect(feed.items[0].link).toBe("https://atom.example.com/entry1");
    expect(feed.items[0].content).toContain("Atom body");
    expect(feed.items[0].publishedAt).toBeInstanceOf(Date);
  });
});

describe("feedItemToArticleValues", () => {
  it("maps an item to sanitized article values", async () => {
    const feed = await parseFeed(RSS);
    const values = feedItemToArticleValues(feed.items[0], {
      userId: "u1",
      feedId: "f1",
      feedTitle: feed.title,
    });
    expect(values).not.toBeNull();
    expect(values!.url).toBe("https://example.com/first");
    expect(values!.feedId).toBe("f1");
    expect(values!.siteName).toBe("Example Blog");
    // Script stripped by sanitization.
    expect(values!.contentHtml).not.toContain("script");
    expect(values!.contentHtml).toContain("Full");
    expect((values!.wordCount ?? 0)).toBeGreaterThan(0);
  });

  it("returns null when the item has no link", () => {
    const values = feedItemToArticleValues(
      { title: "x", link: null, content: null, summary: null, publishedAt: null },
      { userId: "u1", feedId: "f1", feedTitle: "T" },
    );
    expect(values).toBeNull();
  });
});

describe("normalizeFeedUrl", () => {
  it("accepts http(s) and strips the hash", () => {
    expect(normalizeFeedUrl(" https://x.com/feed#a ")).toBe("https://x.com/feed");
  });
  it("rejects non-http and empty", () => {
    expect(() => normalizeFeedUrl("")).toThrow();
    expect(() => normalizeFeedUrl("ftp://x.com")).toThrow();
  });
});

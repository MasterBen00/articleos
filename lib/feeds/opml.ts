import { JSDOM } from "jsdom";

export interface OpmlFeed {
  url: string;
  title: string | null;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Build an OPML 2.0 document from the user's feeds. */
export function buildOpml(feeds: OpmlFeed[]): string {
  const outlines = feeds
    .map((feed) => {
      const title = escapeXml(feed.title?.trim() || feed.url);
      const url = escapeXml(feed.url);
      return `    <outline type="rss" text="${title}" title="${title}" xmlUrl="${url}" />`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head>
    <title>ArticleOS feeds</title>
  </head>
  <body>
${outlines}
  </body>
</opml>
`;
}

/**
 * Parse OPML XML into a list of feeds (any `outline` with an `xmlUrl`, including
 * nested ones). Returns [] on unparseable input.
 */
export function parseOpml(xml: string): OpmlFeed[] {
  let doc: Document;
  try {
    doc = new JSDOM(xml, { contentType: "text/xml" }).window.document;
  } catch {
    return [];
  }
  const out: OpmlFeed[] = [];
  const seen = new Set<string>();
  for (const node of Array.from(doc.querySelectorAll("outline"))) {
    const url = node.getAttribute("xmlUrl")?.trim();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const title =
      node.getAttribute("title")?.trim() ||
      node.getAttribute("text")?.trim() ||
      null;
    out.push({ url, title });
  }
  return out;
}

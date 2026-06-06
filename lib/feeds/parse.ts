import Parser from "rss-parser";
import { sanitizeArticleHtml } from "@/lib/ingest/sanitize";
import type { NewArticle } from "@/lib/db/schema";

export interface ParsedItem {
  title: string | null;
  link: string | null;
  /** Best available HTML content (content:encoded > content), unsanitized. */
  content: string | null;
  /** Short plain-text summary. */
  summary: string | null;
  publishedAt: Date | null;
}

export interface ParsedFeed {
  title: string | null;
  items: ParsedItem[];
}

const parser = new Parser({
  customFields: { item: [["content:encoded", "contentEncoded"]] },
});

/** Validate/normalize a feed URL (http/https). Throws on invalid input. */
export function normalizeFeedUrl(input: string): string {
  const trimmed = (input ?? "").trim();
  if (!trimmed) throw new Error("Please enter a feed URL.");
  let u: URL;
  try {
    u = new URL(trimmed);
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error("Only http and https feed URLs are supported.");
  }
  u.hash = "";
  return u.toString();
}

function toDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Parse RSS/Atom XML into a normalized feed (rss-parser handles both). */
export async function parseFeed(xml: string): Promise<ParsedFeed> {
  const feed = await parser.parseString(xml);
  const items: ParsedItem[] = (feed.items ?? []).map((item) => {
    const withExtras = item as typeof item & { contentEncoded?: string };
    return {
      title: item.title?.trim() || null,
      link: item.link?.trim() || null,
      content: withExtras.contentEncoded || item.content || null,
      summary: item.contentSnippet?.trim() || null,
      publishedAt: toDate(item.isoDate) ?? toDate(item.pubDate),
    };
  });
  return { title: feed.title?.trim() || null, items };
}

function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

/**
 * Map a parsed feed item to article insert values (pure: no I/O). Sanitizes the
 * feed-provided HTML and derives plain text / word count. Returns null when the
 * item has no usable link.
 */
export function feedItemToArticleValues(
  item: ParsedItem,
  ctx: { userId: string; feedId: string; feedTitle: string | null },
): NewArticle | null {
  if (!item.link) return null;

  const contentHtml = item.content ? sanitizeArticleHtml(item.content) : null;
  const textContent =
    item.summary ??
    (contentHtml ? contentHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : null);

  return {
    userId: ctx.userId,
    feedId: ctx.feedId,
    url: item.link,
    title: item.title,
    siteName: ctx.feedTitle,
    excerpt: item.summary ? item.summary.slice(0, 280) : null,
    contentHtml,
    textContent,
    wordCount: textContent ? countWords(textContent) : 0,
    publishedAt: item.publishedAt,
  };
}

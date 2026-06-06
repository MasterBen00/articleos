import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import { IngestError } from "./errors";

export interface ExtractedArticle {
  title: string | null;
  byline: string | null;
  siteName: string | null;
  excerpt: string | null;
  /** Raw readable HTML from Readability (NOT yet sanitized). */
  contentHtml: string;
  textContent: string;
  wordCount: number;
}

const FETCH_TIMEOUT_MS = 15_000;
// A browser-like UA improves success on sites that reject obvious bots.
const USER_AGENT =
  "Mozilla/5.0 (compatible; ArticleOS/0.1; +https://github.com/) AppleWebKit/537.36";

async function fetchHtml(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml",
      },
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new IngestError("Timed out fetching that page.");
    }
    throw new IngestError("Could not reach that URL.");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    throw new IngestError(`The page returned an error (HTTP ${res.status}).`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("html")) {
    throw new IngestError("That URL is not an HTML page.");
  }

  return res.text();
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Parse already-fetched HTML into a readable article. Separated from
 * {@link extractArticle} so it can be unit-tested against fixture HTML.
 *
 * @param html  Raw page HTML.
 * @param url   The page URL (used to resolve relative links/images).
 */
export function parseArticle(html: string, url: string): ExtractedArticle {
  const dom = new JSDOM(html, { url });
  const reader = new Readability(dom.window.document);
  const result = reader.parse();

  if (!result || !result.content) {
    throw new IngestError(
      "Couldn't extract readable content from that page.",
    );
  }

  return {
    title: result.title?.trim() || null,
    byline: result.byline?.trim() || null,
    siteName: result.siteName?.trim() || null,
    excerpt: result.excerpt?.trim() || null,
    contentHtml: result.content,
    textContent: result.textContent?.trim() ?? "",
    wordCount: countWords(result.textContent ?? ""),
  };
}

/** Fetch a URL and extract its readable article content. */
export async function extractArticle(url: string): Promise<ExtractedArticle> {
  const html = await fetchHtml(url);
  return parseArticle(html, url);
}

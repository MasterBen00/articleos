import { after } from "next/server";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { isAIConfigured } from "@/lib/ai/config";
import { enrichArticle } from "@/lib/enrich/enrich";
import { normalizeUrl } from "./url";
import { extractArticle } from "./extract";
import { sanitizeArticleHtml } from "./sanitize";
import { IngestError } from "./errors";

export type SaveResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

/**
 * Postgres unique-violation SQLSTATE. Drizzle wraps driver errors in a
 * DrizzleQueryError, so the original code may live on `.cause` — check both.
 */
function isUniqueViolation(err: unknown): boolean {
  let cur: unknown = err;
  for (let i = 0; i < 5 && cur; i++) {
    if (
      typeof cur === "object" &&
      "code" in cur &&
      (cur as { code?: string }).code === "23505"
    ) {
      return true;
    }
    cur = (cur as { cause?: unknown }).cause;
  }
  return false;
}

/**
 * Core ingestion: normalize -> fetch + Readability -> sanitize -> insert, then
 * schedule background enrichment (Slice 9). Shared by the add form, quick-save,
 * and bulk import. Caller is responsible for auth; pass the resolved userId.
 */
export async function saveArticleForUser(
  userId: string,
  rawUrl: string,
): Promise<SaveResult> {
  let url: string;
  try {
    url = normalizeUrl(rawUrl);
  } catch (err) {
    if (err instanceof IngestError) return { ok: false, error: err.message };
    return { ok: false, error: "Invalid URL." };
  }

  try {
    const extracted = await extractArticle(url);
    const contentHtml = sanitizeArticleHtml(extracted.contentHtml);

    const [row] = await db
      .insert(articles)
      .values({
        userId,
        url,
        title: extracted.title,
        byline: extracted.byline,
        siteName: extracted.siteName,
        excerpt: extracted.excerpt,
        contentHtml,
        textContent: extracted.textContent,
        wordCount: extracted.wordCount,
      })
      .returning({ id: articles.id });

    // Ambient AI (Slice 9): enrich after the response, off the critical path.
    if (isAIConfigured()) {
      after(async () => {
        try {
          await enrichArticle(row.id, userId);
        } catch {
          // best-effort; the cron catch-up retries pending items
        }
      });
    }

    return { ok: true, id: row.id };
  } catch (err) {
    if (err instanceof IngestError) return { ok: false, error: err.message };
    if (isUniqueViolation(err)) {
      return { ok: false, error: "You've already saved that URL." };
    }
    console.error("saveArticleForUser failed:", err);
    return { ok: false, error: "Something went wrong saving that article." };
  }
}

import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { isAIConfigured } from "@/lib/ai/config";
import { enqueueEnrichmentJob } from "@/lib/jobs/queue";
import { scheduleJobDrain } from "@/lib/jobs/schedule";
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

    // Slice 13: enqueue durable enrichment work, then attempt a tiny immediate
    // drain after the response so successful saves still feel responsive.
    if (isAIConfigured()) {
      await enqueueEnrichmentJob({ articleId: row.id, userId });
      scheduleJobDrain(1);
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

export interface ExtractedFields {
  /** Canonical/synthetic URL used for the unique (user_id, url) key. */
  url: string;
  title: string | null;
  contentHtml: string | null;
  textContent: string | null;
  byline?: string | null;
  siteName?: string | null;
  excerpt?: string | null;
  wordCount?: number | null;
}

/**
 * Ingest pre-extracted content (uploads, transcripts, etc.) — the sibling of
 * `saveArticleForUser` for sources that already carry their content rather than
 * a fetchable URL (Slice 19). HTML is sanitized here; enrichment is enqueued the
 * same way. Caller resolves auth and passes userId.
 */
export async function saveExtractedArticle(
  userId: string,
  fields: ExtractedFields,
): Promise<SaveResult> {
  try {
    const contentHtml = fields.contentHtml
      ? sanitizeArticleHtml(fields.contentHtml)
      : null;
    const wordCount =
      fields.wordCount ??
      (fields.textContent
        ? fields.textContent.split(/\s+/).filter(Boolean).length
        : null);

    const [row] = await db
      .insert(articles)
      .values({
        userId,
        url: fields.url,
        title: fields.title,
        byline: fields.byline ?? null,
        siteName: fields.siteName ?? null,
        excerpt: fields.excerpt ?? null,
        contentHtml,
        textContent: fields.textContent,
        wordCount,
      })
      .returning({ id: articles.id });

    if (isAIConfigured()) {
      await enqueueEnrichmentJob({ articleId: row.id, userId });
      scheduleJobDrain(1);
    }

    return { ok: true, id: row.id };
  } catch (err) {
    if (err instanceof IngestError) return { ok: false, error: err.message };
    if (isUniqueViolation(err)) {
      return { ok: false, error: "You've already saved that." };
    }
    console.error("saveExtractedArticle failed:", err);
    return { ok: false, error: "Something went wrong saving that." };
  }
}

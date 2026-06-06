import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles, feeds, type Feed } from "@/lib/db/schema";
import { isAIConfigured } from "@/lib/ai/config";
import { enqueueEnrichmentJobs } from "@/lib/jobs/queue";
import { extractArticle } from "@/lib/ingest/extract";
import { sanitizeArticleHtml } from "@/lib/ingest/sanitize";
import { fetchFeedXml } from "./fetch";
import { parseFeed, feedItemToArticleValues } from "./parse";
import { matchesFeedRules } from "./rules";

const MAX_ITEMS_PER_REFRESH = 20;
// Cap how many content-less items we full-extract per refresh (bounds cost).
const MAX_FULL_EXTRACT = 5;

export interface RefreshResult {
  added: number;
  insertedIds: string[];
}

/**
 * Fetch a feed, insert its new items as articles (dedup by (user_id, url)), and
 * stamp the feed. Records `last_error` on failure (then rethrows so callers can
 * count it). For items the feed ships without body content, best-effort full
 * Readability extraction fills the body (Slice 11, capped).
 */
export async function refreshFeed(feed: Feed): Promise<RefreshResult> {
  // Muted feeds are kept as subscriptions but never import new items.
  if (feed.isMuted) return { added: 0, insertedIds: [] };

  let xml: string;
  let parsed: Awaited<ReturnType<typeof parseFeed>>;
  try {
    xml = await fetchFeedXml(feed.url);
    parsed = await parseFeed(xml);
  } catch (err) {
    await db
      .update(feeds)
      .set({
        lastError: (err as Error).message ?? "Refresh failed.",
        lastErrorAt: sql`now()`,
        lastFetchedAt: sql`now()`,
      })
      .where(eq(feeds.id, feed.id));
    throw err;
  }

  const rows = parsed.items
    .slice(0, MAX_ITEMS_PER_REFRESH)
    .map((item) =>
      feedItemToArticleValues(item, {
        userId: feed.userId,
        feedId: feed.id,
        feedTitle: parsed.title ?? feed.title,
      }),
    )
    .filter((v): v is NonNullable<typeof v> => v !== null)
    // Keyword save rules (Slice 17): only keep items matching the feed's rules.
    .filter((v) =>
      matchesFeedRules(v.title ?? "", {
        include: feed.includeKeywords,
        exclude: feed.excludeKeywords,
      }),
    );

  // Full-extract a capped number of content-less items.
  let extracts = 0;
  for (const row of rows) {
    if (extracts >= MAX_FULL_EXTRACT) break;
    if (row.contentHtml || !row.url) continue;
    extracts += 1;
    try {
      const full = await extractArticle(row.url);
      row.contentHtml = sanitizeArticleHtml(full.contentHtml);
      row.textContent = full.textContent;
      row.wordCount = full.wordCount;
      if (!row.excerpt && full.excerpt) row.excerpt = full.excerpt;
    } catch {
      // keep the feed-provided (empty) content; not fatal
    }
  }

  let added = 0;
  let insertedIds: string[] = [];
  if (rows.length > 0) {
    const inserted = await db
      .insert(articles)
      .values(rows)
      .onConflictDoNothing({ target: [articles.userId, articles.url] })
      .returning({ id: articles.id });
    added = inserted.length;
    insertedIds = inserted.map((row) => row.id);
    if (insertedIds.length > 0 && isAIConfigured()) {
      await enqueueEnrichmentJobs(
        insertedIds.map((articleId) => ({ articleId, userId: feed.userId })),
      );
    }
  }

  await db
    .update(feeds)
    .set({
      title: parsed.title ?? feed.title,
      lastFetchedAt: sql`now()`,
      lastError: null,
      lastErrorAt: null,
    })
    .where(eq(feeds.id, feed.id));

  return { added, insertedIds };
}

/** Refresh all of a user's feeds; per-feed errors are collected, not thrown. */
export async function refreshFeedsForUser(
  userId: string,
): Promise<{ added: number; errors: number }> {
  const userFeeds = await db
    .select()
    .from(feeds)
    .where(eq(feeds.userId, userId));

  let added = 0;
  let errors = 0;
  for (const feed of userFeeds) {
    try {
      added += (await refreshFeed(feed)).added;
    } catch {
      errors += 1;
    }
  }
  return { added, errors };
}

/** Refresh feeds not fetched within maxAgeMs (for the cron job). */
export async function refreshDueFeeds(
  maxAgeMs: number,
  limit = 50,
): Promise<{ feeds: number; added: number; errors: number }> {
  const cutoff = new Date(Date.now() - maxAgeMs);
  const due = await db
    .select()
    .from(feeds)
    .where(or(isNull(feeds.lastFetchedAt), lt(feeds.lastFetchedAt, cutoff)))
    .limit(limit);

  let added = 0;
  let errors = 0;
  for (const feed of due) {
    try {
      added += (await refreshFeed(feed)).added;
    } catch {
      errors += 1;
    }
  }
  return { feeds: due.length, added, errors };
}

// Re-export for callers that only need a single feed by id within a user scope.
export async function getUserFeed(
  feedId: string,
  userId: string,
): Promise<Feed | null> {
  const [row] = await db
    .select()
    .from(feeds)
    .where(and(eq(feeds.id, feedId), eq(feeds.userId, userId)))
    .limit(1);
  return row ?? null;
}

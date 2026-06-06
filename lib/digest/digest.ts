import { and, desc, eq, gt, isNull, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import type { DigestItem } from "./prompt";
import {
  DEFAULT_DIGEST_FILTERS,
  type DigestFilters,
} from "./filters";

export { buildDigestPrompt, type DigestItem } from "./prompt";
export {
  parseDigestFilters,
  DEFAULT_DIGEST_FILTERS,
  type DigestFilters,
} from "./filters";

function sourceOf(siteName: string | null, url: string): string {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Recent, non-archived articles for the user's digest, narrowed by filters. */
export async function getRecentForDigest(
  userId: string,
  filters: DigestFilters = DEFAULT_DIGEST_FILTERS,
  limit = 20,
): Promise<DigestItem[]> {
  const conds: SQL[] = [
    eq(articles.userId, userId),
    eq(articles.isArchived, false),
    isNull(articles.deletedAt),
    gt(articles.createdAt, sql`now() - ${`${filters.days} days`}::interval`),
  ];

  if (filters.scope === "unread") conds.push(eq(articles.openCount, 0));
  else if (filters.scope === "favorites")
    conds.push(eq(articles.isFavorite, true));

  if (filters.category) conds.push(eq(articles.category, filters.category));
  if (filters.source) conds.push(eq(articles.siteName, filters.source));
  if (filters.tag)
    conds.push(sql`${articles.tags} @> ${JSON.stringify([filters.tag])}::jsonb`);

  const rows = await db
    .select({
      id: articles.id,
      title: articles.title,
      url: articles.url,
      siteName: articles.siteName,
      summary: articles.summary,
      category: articles.category,
      tags: articles.tags,
    })
    .from(articles)
    .where(and(...conds))
    .orderBy(desc(articles.createdAt))
    .limit(limit);

  return rows.map((r) => ({
    id: r.id,
    title: r.title || "Untitled",
    source: sourceOf(r.siteName, r.url),
    summary: r.summary,
    category: r.category,
    tags: r.tags,
  }));
}

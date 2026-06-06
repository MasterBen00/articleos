import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import type { DigestItem } from "./prompt";

export { buildDigestPrompt, type DigestItem } from "./prompt";

function sourceOf(siteName: string | null, url: string): string {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Recent (≤ `days`) unread, non-archived articles for the user's digest. */
export async function getRecentForDigest(
  userId: string,
  days = 7,
  limit = 20,
): Promise<DigestItem[]> {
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
    .where(
      and(
        eq(articles.userId, userId),
        eq(articles.isArchived, false),
        eq(articles.openCount, 0),
        gt(articles.createdAt, sql`now() - ${`${days} days`}::interval`),
      ),
    )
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

import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { isAIConfigured } from "@/lib/ai/config";
import { enrichArticle } from "./enrich";

/**
 * The enrichment "queue" is simply articles with `enriched_at IS NULL`.
 * `enrichPending` processes a capped batch of them, best-effort.
 *
 * @param userId  limit to one user, or null for all users (cron catch-up)
 */
export async function enrichPending(
  userId: string | null,
  limit = 10,
): Promise<{ enriched: number }> {
  if (!isAIConfigured()) return { enriched: 0 };

  const where = userId
    ? and(
        eq(articles.userId, userId),
        isNull(articles.enrichedAt),
        isNull(articles.deletedAt),
      )
    : and(isNull(articles.enrichedAt), isNull(articles.deletedAt));

  const pending = await db
    .select({ id: articles.id, userId: articles.userId })
    .from(articles)
    .where(where)
    .limit(limit);

  let enriched = 0;
  for (const a of pending) {
    try {
      await enrichArticle(a.id, a.userId);
      enriched += 1;
    } catch {
      // best-effort; a failed item stays pending (enriched_at still null)
    }
  }
  return { enriched };
}

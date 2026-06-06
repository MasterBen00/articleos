import { and, eq, ne, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { cosineSimilarity } from "./score";

export interface RelatedArticle {
  id: string;
  title: string;
  source: string;
}

function sourceOf(siteName: string | null, url: string): string {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Articles most similar to the given one by embedding cosine (same user,
 * excluding itself). Returns [] when the article has no embedding or there are
 * no other embedded articles. Cosine is computed in TS (no pgvector).
 */
export async function getRelated(
  articleId: string,
  userId: string,
  limit = 5,
): Promise<RelatedArticle[]> {
  const [base] = await db
    .select({ embedding: articles.embedding })
    .from(articles)
    .where(and(eq(articles.id, articleId), eq(articles.userId, userId)))
    .limit(1);

  if (!base?.embedding || base.embedding.length === 0) return [];

  const candidates = await db
    .select({
      id: articles.id,
      title: articles.title,
      url: articles.url,
      siteName: articles.siteName,
      embedding: articles.embedding,
    })
    .from(articles)
    .where(
      and(
        eq(articles.userId, userId),
        ne(articles.id, articleId),
        isNotNull(articles.embedding),
        isNull(articles.deletedAt),
      ),
    );

  return candidates
    .map((c) => ({
      id: c.id,
      title: c.title || "Untitled",
      source: sourceOf(c.siteName, c.url),
      score: cosineSimilarity(base.embedding!, c.embedding ?? []),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ id, title, source }) => ({ id, title, source }));
}

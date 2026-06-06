import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles, highlights, type Highlight } from "@/lib/db/schema";

/** A user's highlights for one article, oldest first. */
export async function listHighlights(
  articleId: string,
  userId: string,
): Promise<Highlight[]> {
  return db
    .select()
    .from(highlights)
    .where(
      and(eq(highlights.articleId, articleId), eq(highlights.userId, userId)),
    )
    .orderBy(asc(highlights.createdAt));
}

/** A highlight enriched with its article's title/url, for the library-wide view. */
export interface HighlightWithArticle {
  id: string;
  articleId: string;
  articleTitle: string;
  articleUrl: string;
  quote: string;
  note: string | null;
  color: string;
  createdAt: Date;
}

/** All of a user's highlights across the library, grouped-friendly ordering
 * (by article, then chronological). */
export async function listAllHighlights(
  userId: string,
): Promise<HighlightWithArticle[]> {
  return db
    .select({
      id: highlights.id,
      articleId: highlights.articleId,
      articleTitle: articles.title,
      articleUrl: articles.url,
      quote: highlights.quote,
      note: highlights.note,
      color: highlights.color,
      createdAt: highlights.createdAt,
    })
    .from(highlights)
    .innerJoin(articles, eq(highlights.articleId, articles.id))
    .where(and(eq(highlights.userId, userId), isNull(articles.deletedAt)))
    .orderBy(asc(articles.title), asc(highlights.createdAt))
    .then((rows) =>
      rows.map((r) => ({
        ...r,
        articleTitle: r.articleTitle ?? "Untitled",
      })),
    );
}

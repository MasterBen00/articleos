import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { highlights, type Highlight } from "@/lib/db/schema";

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

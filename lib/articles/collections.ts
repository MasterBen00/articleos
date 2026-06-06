import { and, count, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  articles,
  collections,
  collectionArticles,
  type Collection,
} from "@/lib/db/schema";
import { SUMMARY_COLUMNS, type ArticleSummary } from "./queries";

export interface CollectionWithCount extends Collection {
  count: number;
}

/** A user's collections, newest first, each with its (non-trashed) item count. */
export async function listCollectionsWithCounts(
  userId: string,
): Promise<CollectionWithCount[]> {
  const rows = await db
    .select({
      id: collections.id,
      userId: collections.userId,
      name: collections.name,
      createdAt: collections.createdAt,
      count: count(articles.id),
    })
    .from(collections)
    .leftJoin(
      collectionArticles,
      eq(collectionArticles.collectionId, collections.id),
    )
    .leftJoin(
      articles,
      and(
        eq(articles.id, collectionArticles.articleId),
        isNull(articles.deletedAt),
      ),
    )
    .where(eq(collections.userId, userId))
    .groupBy(collections.id)
    .orderBy(desc(collections.createdAt));
  return rows.map((r) => ({ ...r, count: Number(r.count) }));
}

/** A collection (owner-scoped) with its non-trashed articles, newest-added first. */
export async function getCollectionWithArticles(
  id: string,
  userId: string,
): Promise<{ collection: Collection; items: ArticleSummary[] } | null> {
  const [collection] = await db
    .select()
    .from(collections)
    .where(and(eq(collections.id, id), eq(collections.userId, userId)))
    .limit(1);
  if (!collection) return null;

  const items = await db
    .select(SUMMARY_COLUMNS)
    .from(collectionArticles)
    .innerJoin(articles, eq(articles.id, collectionArticles.articleId))
    .where(
      and(
        eq(collectionArticles.collectionId, id),
        eq(articles.userId, userId),
        isNull(articles.deletedAt),
      ),
    )
    .orderBy(desc(collectionArticles.addedAt));

  return { collection, items };
}

/** The ids of collections that contain a given article (owner-scoped). */
export async function collectionIdsForArticle(
  articleId: string,
  userId: string,
): Promise<string[]> {
  const rows = await db
    .select({ collectionId: collectionArticles.collectionId })
    .from(collectionArticles)
    .innerJoin(
      collections,
      eq(collections.id, collectionArticles.collectionId),
    )
    .where(
      and(
        eq(collectionArticles.articleId, articleId),
        eq(collections.userId, userId),
      ),
    );
  return rows.map((r) => r.collectionId);
}

import { count, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { feeds, articles } from "@/lib/db/schema";

export interface FeedSummary {
  id: string;
  url: string;
  title: string | null;
  lastFetchedAt: Date | null;
  lastError: string | null;
  createdAt: Date;
  articleCount: number;
  isMuted: boolean;
  includeKeywords: string | null;
  excludeKeywords: string | null;
}

/** A user's feeds, newest first, with how many articles each has produced. */
export async function listFeeds(userId: string): Promise<FeedSummary[]> {
  return db
    .select({
      id: feeds.id,
      url: feeds.url,
      title: feeds.title,
      lastFetchedAt: feeds.lastFetchedAt,
      lastError: feeds.lastError,
      createdAt: feeds.createdAt,
      articleCount: count(articles.id),
      isMuted: feeds.isMuted,
      includeKeywords: feeds.includeKeywords,
      excludeKeywords: feeds.excludeKeywords,
    })
    .from(feeds)
    .leftJoin(articles, eq(articles.feedId, feeds.id))
    .where(eq(feeds.userId, userId))
    .groupBy(feeds.id)
    .orderBy(desc(feeds.createdAt));
}

import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles, type Article } from "@/lib/db/schema";
import type { LibraryFilters } from "./filters";

/** Summary fields for the library list (avoids loading full article bodies). */
export type ArticleSummary = Pick<
  Article,
  | "id"
  | "title"
  | "url"
  | "siteName"
  | "excerpt"
  | "wordCount"
  | "isRead"
  | "openCount"
  | "totalReadSeconds"
  | "maxScrollPct"
  | "category"
  | "tags"
  | "isFavorite"
  | "isArchived"
  | "createdAt"
>;

const SUMMARY_COLUMNS = {
  id: articles.id,
  title: articles.title,
  url: articles.url,
  siteName: articles.siteName,
  excerpt: articles.excerpt,
  wordCount: articles.wordCount,
  isRead: articles.isRead,
  openCount: articles.openCount,
  totalReadSeconds: articles.totalReadSeconds,
  maxScrollPct: articles.maxScrollPct,
  category: articles.category,
  tags: articles.tags,
  isFavorite: articles.isFavorite,
  isArchived: articles.isArchived,
  createdAt: articles.createdAt,
} as const;

const READ_THRESHOLD = 85;

/** A user's saved articles, newest first (unfiltered). */
export async function listArticles(
  userId: string,
): Promise<ArticleSummary[]> {
  return db
    .select(SUMMARY_COLUMNS)
    .from(articles)
    .where(eq(articles.userId, userId))
    .orderBy(desc(articles.createdAt));
}

/** Search / filter / sort a user's library (Slice 8). */
export async function queryArticles(
  userId: string,
  f: LibraryFilters,
): Promise<ArticleSummary[]> {
  const conds: SQL[] = [eq(articles.userId, userId)];

  // View: default hides archived; archive view shows only archived.
  if (f.view === "archive") conds.push(eq(articles.isArchived, true));
  else conds.push(eq(articles.isArchived, false));
  if (f.view === "favorites") conds.push(eq(articles.isFavorite, true));

  if (f.q) {
    const like = `%${f.q}%`;
    const m = or(
      ilike(articles.title, like),
      ilike(articles.excerpt, like),
      ilike(articles.summary, like),
      ilike(articles.textContent, like),
    );
    if (m) conds.push(m);
  }

  if (f.status === "unread") conds.push(eq(articles.openCount, 0));
  else if (f.status === "read")
    conds.push(sql`${articles.maxScrollPct} >= ${READ_THRESHOLD}`);
  else if (f.status === "reading")
    conds.push(
      sql`${articles.openCount} > 0 and ${articles.maxScrollPct} < ${READ_THRESHOLD}`,
    );

  if (f.category) conds.push(eq(articles.category, f.category));
  if (f.tag) conds.push(sql`${articles.tags} @> ${JSON.stringify([f.tag])}::jsonb`);

  const order =
    f.sort === "oldest"
      ? asc(articles.createdAt)
      : f.sort === "recent"
        ? desc(articles.lastOpenedAt)
        : f.sort === "most-read"
          ? desc(articles.totalReadSeconds)
          : desc(articles.createdAt);

  return db
    .select(SUMMARY_COLUMNS)
    .from(articles)
    .where(and(...conds))
    .orderBy(order);
}

/** Distinct, non-null categories present in the user's (non-archived) library. */
export async function listCategories(userId: string): Promise<string[]> {
  const rows = await db
    .selectDistinct({ category: articles.category })
    .from(articles)
    .where(and(eq(articles.userId, userId), sql`${articles.category} is not null`));
  return rows
    .map((r) => r.category)
    .filter((c): c is string => Boolean(c))
    .sort();
}

export interface LibraryStats {
  total: number;
  unread: number;
  reading: number;
  read: number;
  favorites: number;
  archived: number;
  addedThisWeek: number;
  totalReadSeconds: number;
}

/** At-a-glance counts for the overview band. */
export async function getLibraryStats(userId: string): Promise<LibraryStats> {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      unread: sql<number>`count(*) filter (where ${articles.openCount} = 0 and ${articles.isArchived} = false)::int`,
      read: sql<number>`count(*) filter (where ${articles.maxScrollPct} >= ${READ_THRESHOLD} and ${articles.isArchived} = false)::int`,
      reading: sql<number>`count(*) filter (where ${articles.openCount} > 0 and ${articles.maxScrollPct} < ${READ_THRESHOLD} and ${articles.isArchived} = false)::int`,
      favorites: sql<number>`count(*) filter (where ${articles.isFavorite} = true)::int`,
      archived: sql<number>`count(*) filter (where ${articles.isArchived} = true)::int`,
      addedThisWeek: sql<number>`count(*) filter (where ${articles.createdAt} > now() - interval '7 days')::int`,
      totalReadSeconds: sql<number>`coalesce(sum(${articles.totalReadSeconds}), 0)::int`,
    })
    .from(articles)
    .where(eq(articles.userId, userId));

  return (
    row ?? {
      total: 0,
      unread: 0,
      reading: 0,
      read: 0,
      favorites: 0,
      archived: 0,
      addedThisWeek: 0,
      totalReadSeconds: 0,
    }
  );
}

/**
 * A single article owned by the given user, or null if not found / not theirs.
 * Scoping by userId prevents reading another user's articles by id.
 */
export async function getArticle(
  id: string,
  userId: string,
): Promise<Article | null> {
  const [row] = await db
    .select()
    .from(articles)
    .where(and(eq(articles.id, id), eq(articles.userId, userId)))
    .limit(1);
  return row ?? null;
}

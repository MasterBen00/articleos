import {
  and,
  asc,
  desc,
  eq,
  ilike,
  isNull,
  isNotNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db } from "@/lib/db";
import { articles, type Article } from "@/lib/db/schema";
import type { LibraryFilters } from "./filters";
import { sortFacets, type Facet } from "./facets";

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
> & {
  /** Highlighted match snippet, present only on full-text searches. */
  snippet?: string | null;
};

export interface PagedArticles {
  items: ArticleSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const SUMMARY_COLUMNS = {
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
    .where(and(eq(articles.userId, userId), isNull(articles.deletedAt)))
    .orderBy(desc(articles.createdAt));
}

/** Search / filter / sort a user's library (Slice 8). */
export async function queryArticles(
  userId: string,
  f: LibraryFilters,
): Promise<ArticleSummary[]> {
  return (await queryArticlesPage(userId, f)).items;
}

export async function queryArticlesPage(
  userId: string,
  f: LibraryFilters,
  page = 1,
  pageSize = 20,
): Promise<PagedArticles> {
  const safePage = Math.max(1, Math.floor(page));
  const safePageSize = Math.max(1, Math.min(50, Math.floor(pageSize)));
  const offset = (safePage - 1) * safePageSize;
  const conds: SQL[] = [eq(articles.userId, userId)];

  // View: trash shows only soft-deleted; every other view hides them.
  if (f.view === "trash") {
    conds.push(isNotNull(articles.deletedAt));
  } else {
    conds.push(isNull(articles.deletedAt));
    // Default hides archived; archive view shows only archived.
    if (f.view === "archive") conds.push(eq(articles.isArchived, true));
    else conds.push(eq(articles.isArchived, false));
    if (f.view === "favorites") conds.push(eq(articles.isFavorite, true));
  }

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
  if (f.source) conds.push(eq(articles.siteName, f.source));
  if (f.feed) conds.push(eq(articles.feedId, f.feed));

  // Full-text relevance (Slice 18): when searching with the default sort, rank by
  // ts_rank over title/excerpt/text and surface a ts_headline snippet.
  const ftsDoc = sql`to_tsvector('english', coalesce(${articles.title}, '') || ' ' || coalesce(${articles.excerpt}, '') || ' ' || coalesce(${articles.textContent}, ''))`;
  const ranked = Boolean(f.q) && f.sort === "newest";

  const order =
    ranked && f.q
      ? sql`ts_rank(${ftsDoc}, plainto_tsquery('english', ${f.q})) desc, ${articles.createdAt} desc`
      : f.sort === "oldest"
        ? asc(articles.createdAt)
        : f.sort === "recent"
          ? desc(articles.lastOpenedAt)
          : f.sort === "most-read"
            ? desc(articles.totalReadSeconds)
            : desc(articles.createdAt);

  const selectColumns = {
    ...SUMMARY_COLUMNS,
    // ts_headline highlights matches with <b>…</b> by default; strip those tags
    // since the snippet renders as plain text on the card.
    snippet: f.q
      ? sql<
          string | null
        >`regexp_replace(ts_headline('english', coalesce(${articles.textContent}, ${articles.excerpt}, ''), plainto_tsquery('english', ${f.q}), 'MaxFragments=2, MinWords=4, MaxWords=18'), '</?b>', '', 'g')`
      : sql<string | null>`null`,
  };

  const where = and(...conds);
  const [items, [{ total }]] = await Promise.all([
    db
      .select(selectColumns)
      .from(articles)
      .where(where)
      .orderBy(order)
      .limit(safePageSize)
      .offset(offset),
    db
      .select({ total: sql<number>`count(*)::int` })
      .from(articles)
      .where(where),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / safePageSize));

  return {
    items,
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  };
}

/** All of a user's articles shaped for export (newest first). */
export async function listArticlesForExport(userId: string) {
  const rows = await db
    .select({
      title: articles.title,
      url: articles.url,
      siteName: articles.siteName,
      category: articles.category,
      tags: articles.tags,
      summary: articles.summary,
      openCount: articles.openCount,
      maxScrollPct: articles.maxScrollPct,
      createdAt: articles.createdAt,
    })
    .from(articles)
    .where(and(eq(articles.userId, userId), isNull(articles.deletedAt)))
    .orderBy(desc(articles.createdAt));

  return rows.map((r) => {
    const status =
      r.openCount === 0
        ? "unread"
        : r.maxScrollPct >= READ_THRESHOLD
          ? "read"
          : "reading";
    const source =
      r.siteName?.trim() ||
      (() => {
        try {
          return new URL(r.url).hostname.replace(/^www\./, "");
        } catch {
          return r.url;
        }
      })();
    return {
      title: r.title,
      url: r.url,
      source,
      category: r.category,
      tags: r.tags,
      status,
      summary: r.summary,
      createdAt: r.createdAt,
    };
  });
}

/** Distinct, non-null categories present in the user's (non-archived) library. */
export async function listCategories(userId: string): Promise<string[]> {
  const rows = await db
    .selectDistinct({ category: articles.category })
    .from(articles)
    .where(
      and(
        eq(articles.userId, userId),
        isNull(articles.deletedAt),
        sql`${articles.category} is not null`,
      ),
    );
  return rows
    .map((r) => r.category)
    .filter((c): c is string => Boolean(c))
    .sort();
}

/** Distinct tags across the user's non-archived library, with article counts. */
export async function listTagsWithCounts(userId: string): Promise<Facet[]> {
  const rows = await db.execute<{ name: string; count: number }>(sql`
    select tag as name, count(*)::int as count
    from ${articles}, jsonb_array_elements_text(${articles.tags}) as tag
    where ${articles.userId} = ${userId}
      and ${articles.isArchived} = false
      and ${articles.deletedAt} is null
      and ${articles.tags} is not null
    group by tag
  `);
  return sortFacets(
    Array.from(rows).map((r) => ({ name: r.name, count: Number(r.count) })),
  );
}

/** Distinct categories across the user's non-archived library, with counts. */
export async function listCategoriesWithCounts(
  userId: string,
): Promise<Facet[]> {
  const rows = await db
    .select({
      name: sql<string>`coalesce(${articles.category}, '')`,
      count: sql<number>`count(*)::int`,
    })
    .from(articles)
    .where(
      and(
        eq(articles.userId, userId),
        eq(articles.isArchived, false),
        isNull(articles.deletedAt),
      ),
    )
    .groupBy(articles.category);
  return sortFacets(rows.map((r) => ({ name: r.name, count: Number(r.count) })));
}

/** Distinct sources (site names) across the user's non-archived library. */
export async function listSourcesWithCounts(userId: string): Promise<Facet[]> {
  const rows = await db
    .select({
      name: sql<string>`coalesce(${articles.siteName}, '')`,
      count: sql<number>`count(*)::int`,
    })
    .from(articles)
    .where(
      and(
        eq(articles.userId, userId),
        eq(articles.isArchived, false),
        isNull(articles.deletedAt),
      ),
    )
    .groupBy(articles.siteName);
  return sortFacets(rows.map((r) => ({ name: r.name, count: Number(r.count) })));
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
    .where(and(eq(articles.userId, userId), isNull(articles.deletedAt)));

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
    .where(
      and(
        eq(articles.id, id),
        eq(articles.userId, userId),
        isNull(articles.deletedAt),
      ),
    )
    .limit(1);
  return row ?? null;
}

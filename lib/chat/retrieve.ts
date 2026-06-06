import { and, desc, eq, ilike, inArray, isNotNull, isNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { getEmbedder } from "@/lib/ai/config";
import { truncateForModel } from "@/lib/ai/summarize";
import { articles, collectionArticles, highlights } from "@/lib/db/schema";
import { cosineSimilarity } from "@/lib/recommend/score";
import type { ChatHistoryTurn, RetrievedContext } from "./prompt";

const SNIPPET_CHARS = 700;

export interface RetrievalScope {
  mode?: "library" | "highlights" | "notes";
  collectionId?: string | null;
  tag?: string | null;
  category?: string | null;
  source?: string | null;
}

function sourceOf(siteName: string | null, url: string) {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function snippetOf(...parts: (string | null)[]) {
  return truncateForModel(parts.find((part) => part?.trim()) || "", SNIPPET_CHARS);
}

function buildRetrievalQuery(query: string, history: ChatHistoryTurn[]) {
  const recentHistory = history
    .slice(-3)
    .map((turn) => `Question: ${turn.question}\nAnswer: ${turn.answer}`)
    .join("\n\n");

  return recentHistory
    ? `${recentHistory}\n\nCurrent question: ${query}`
    : query;
}

export async function retrieveContext(
  userId: string,
  query: string,
  k = 5,
  history: ChatHistoryTurn[] = [],
  scope: RetrievalScope = {},
): Promise<RetrievedContext[]> {
  const retrievalQuery = buildRetrievalQuery(query, history);
  const mode = scope.mode ?? "library";
  const articleIds = await articleIdsForScope(userId, scope);
  if (articleIds && articleIds.length === 0) return [];

  if (mode === "highlights") {
    return retrieveHighlightContext(userId, query, k, articleIds);
  }

  if (mode === "notes") {
    return retrieveNoteContext(userId, query, k, articleIds);
  }

  const embedder = getEmbedder();

  if (embedder) {
    let queryVector: number[] | undefined;
    try {
      [queryVector] = await embedder.embed([retrievalQuery]);
    } catch {
      queryVector = undefined;
    }

    if (queryVector && queryVector.length > 0) {
      const conds: SQL[] = [
        eq(articles.userId, userId),
        isNotNull(articles.embedding),
        isNull(articles.deletedAt),
      ];
      if (articleIds) conds.push(inArray(articles.id, articleIds));
      if (scope.tag)
        conds.push(sql`${articles.tags} @> ${JSON.stringify([scope.tag])}::jsonb`);
      if (scope.category) conds.push(eq(articles.category, scope.category));
      if (scope.source) conds.push(eq(articles.siteName, scope.source));

      const rows = await db
        .select({
          id: articles.id,
          title: articles.title,
          url: articles.url,
          siteName: articles.siteName,
          summary: articles.summary,
          note: articles.note,
          textContent: articles.textContent,
          embedding: articles.embedding,
        })
        .from(articles)
        .where(and(...conds));

      return rows
        .map((row) => ({
          id: row.id,
          title: row.title || "Untitled",
          source: sourceOf(row.siteName, row.url),
          snippet: snippetOf(row.summary, row.note, row.textContent),
          score: cosineSimilarity(queryVector, row.embedding ?? []),
        }))
        .sort((left, right) => right.score - left.score)
        .slice(0, k)
        .map(({ id, title, source, snippet }) => ({ id, title, source, snippet }));
    }
  }

  const like = `%${query}%`;
  const conds: SQL[] = [
    eq(articles.userId, userId),
    isNull(articles.deletedAt),
  ];
  if (articleIds) conds.push(inArray(articles.id, articleIds));
  if (scope.tag)
    conds.push(sql`${articles.tags} @> ${JSON.stringify([scope.tag])}::jsonb`);
  if (scope.category) conds.push(eq(articles.category, scope.category));
  if (scope.source) conds.push(eq(articles.siteName, scope.source));

  const rows = await db
    .select({
      id: articles.id,
      title: articles.title,
      url: articles.url,
      siteName: articles.siteName,
      summary: articles.summary,
      note: articles.note,
      textContent: articles.textContent,
    })
    .from(articles)
    .where(
      and(
        ...conds,
        or(
          ilike(articles.title, like),
          ilike(articles.summary, like),
          ilike(articles.note, like),
          ilike(articles.textContent, like),
        ),
      ),
    )
    .orderBy(desc(articles.createdAt))
    .limit(k);

  return rows.map((row) => ({
    id: row.id,
    title: row.title || "Untitled",
    source: sourceOf(row.siteName, row.url),
    snippet: snippetOf(row.summary, row.note, row.textContent),
  }));
}

async function articleIdsForScope(
  userId: string,
  scope: RetrievalScope,
): Promise<string[] | null> {
  if (!scope.collectionId) return null;
  const rows = await db
    .select({ articleId: collectionArticles.articleId })
    .from(collectionArticles)
    .innerJoin(articles, eq(articles.id, collectionArticles.articleId))
    .where(
      and(
        eq(collectionArticles.collectionId, scope.collectionId),
        eq(articles.userId, userId),
        isNull(articles.deletedAt),
      ),
    );
  return rows.map((row) => row.articleId);
}

async function retrieveHighlightContext(
  userId: string,
  query: string,
  k: number,
  articleIds: string[] | null,
): Promise<RetrievedContext[]> {
  const like = `%${query}%`;
  const conds: SQL[] = [
    eq(highlights.userId, userId),
    isNull(articles.deletedAt),
    or(ilike(highlights.quote, like), ilike(highlights.note, like))!,
  ];
  if (articleIds) conds.push(inArray(articles.id, articleIds));

  const rows = await db
    .select({
      id: articles.id,
      title: articles.title,
      url: articles.url,
      siteName: articles.siteName,
      quote: highlights.quote,
      note: highlights.note,
    })
    .from(highlights)
    .innerJoin(articles, eq(articles.id, highlights.articleId))
    .where(and(...conds))
    .orderBy(desc(highlights.createdAt))
    .limit(k);

  return rows.map((row) => ({
    id: row.id,
    title: row.title || "Untitled",
    source: sourceOf(row.siteName, row.url),
    snippet: snippetOf(row.note, row.quote),
  }));
}

async function retrieveNoteContext(
  userId: string,
  query: string,
  k: number,
  articleIds: string[] | null,
): Promise<RetrievedContext[]> {
  const like = `%${query}%`;
  const conds: SQL[] = [
    eq(articles.userId, userId),
    isNull(articles.deletedAt),
    isNotNull(articles.note),
    or(ilike(articles.title, like), ilike(articles.note, like))!,
  ];
  if (articleIds) conds.push(inArray(articles.id, articleIds));

  const rows = await db
    .select({
      id: articles.id,
      title: articles.title,
      url: articles.url,
      siteName: articles.siteName,
      note: articles.note,
    })
    .from(articles)
    .where(and(...conds))
    .orderBy(desc(articles.createdAt))
    .limit(k);

  return rows.map((row) => ({
    id: row.id,
    title: row.title || "Untitled",
    source: sourceOf(row.siteName, row.url),
    snippet: snippetOf(row.note),
  }));
}

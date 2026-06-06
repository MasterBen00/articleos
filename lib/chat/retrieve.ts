import { and, desc, eq, ilike, isNotNull, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { getEmbedder } from "@/lib/ai/config";
import { truncateForModel } from "@/lib/ai/summarize";
import { articles } from "@/lib/db/schema";
import { cosineSimilarity } from "@/lib/recommend/score";
import type { ChatHistoryTurn, RetrievedContext } from "./prompt";

const SNIPPET_CHARS = 700;

function sourceOf(siteName: string | null, url: string) {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function snippetOf(summary: string | null, text: string | null) {
  return truncateForModel(summary || text || "", SNIPPET_CHARS);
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
): Promise<RetrievedContext[]> {
  const retrievalQuery = buildRetrievalQuery(query, history);
  const embedder = getEmbedder();

  if (embedder) {
    let queryVector: number[] | undefined;
    try {
      [queryVector] = await embedder.embed([retrievalQuery]);
    } catch {
      queryVector = undefined;
    }

    if (queryVector && queryVector.length > 0) {
      const rows = await db
        .select({
          id: articles.id,
          title: articles.title,
          url: articles.url,
          siteName: articles.siteName,
          summary: articles.summary,
          textContent: articles.textContent,
          embedding: articles.embedding,
        })
        .from(articles)
        .where(and(eq(articles.userId, userId), isNotNull(articles.embedding)));

      return rows
        .map((row) => ({
          id: row.id,
          title: row.title || "Untitled",
          source: sourceOf(row.siteName, row.url),
          snippet: snippetOf(row.summary, row.textContent),
          score: cosineSimilarity(queryVector, row.embedding ?? []),
        }))
        .sort((left, right) => right.score - left.score)
        .slice(0, k)
        .map(({ id, title, source, snippet }) => ({ id, title, source, snippet }));
    }
  }

  const like = `%${query}%`;
  const rows = await db
    .select({
      id: articles.id,
      title: articles.title,
      url: articles.url,
      siteName: articles.siteName,
      summary: articles.summary,
      textContent: articles.textContent,
    })
    .from(articles)
    .where(
      and(
        eq(articles.userId, userId),
        or(
          ilike(articles.title, like),
          ilike(articles.summary, like),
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
    snippet: snippetOf(row.summary, row.textContent),
  }));
}

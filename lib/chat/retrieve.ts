import { and, eq, ilike, isNotNull, or, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { getEmbedder } from "@/lib/ai/config";
import { cosineSimilarity } from "@/lib/recommend/score";
import { truncateForModel } from "@/lib/ai/summarize";
import type { RetrievedContext } from "./prompt";

const SNIPPET_CHARS = 700;

function sourceOf(siteName: string | null, url: string): string {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function snippetOf(summary: string | null, text: string | null): string {
  return truncateForModel(summary || text || "", SNIPPET_CHARS);
}

/**
 * Retrieve the most relevant articles for a question. Uses embedding cosine when
 * an embed model is configured; otherwise falls back to a keyword (ILIKE) match.
 * Always scoped to the user.
 */
export async function retrieveContext(
  userId: string,
  query: string,
  k = 5,
): Promise<RetrievedContext[]> {
  const embedder = getEmbedder();

  if (embedder) {
    let qvec: number[] | undefined;
    try {
      [qvec] = await embedder.embed([query]);
    } catch {
      qvec = undefined;
    }
    if (qvec && qvec.length > 0) {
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
        .map((r) => ({
          id: r.id,
          title: r.title || "Untitled",
          source: sourceOf(r.siteName, r.url),
          snippet: snippetOf(r.summary, r.textContent),
          score: cosineSimilarity(qvec!, r.embedding ?? []),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, k)
        .map(({ id, title, source, snippet }) => ({ id, title, source, snippet }));
    }
  }

  // Keyword fallback (no embeddings / embed failed).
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

  return rows.map((r) => ({
    id: r.id,
    title: r.title || "Untitled",
    source: sourceOf(r.siteName, r.url),
    snippet: snippetOf(r.summary, r.textContent),
  }));
}

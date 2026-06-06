import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { getAIProvider, getEmbedder } from "@/lib/ai/config";
import { buildEnrichmentGraph } from "./graph";

export interface EnrichResult {
  summary: string | null;
  tags: string[];
  category: string | null;
  embedded: boolean;
}

/**
 * Run the LangGraph enrichment pipeline on one of the user's articles and persist
 * the outputs. Scoped by user. Returns the produced values, or null if the
 * article isn't found / not theirs.
 */
export async function enrichArticle(
  articleId: string,
  userId: string,
): Promise<EnrichResult | null> {
  const [article] = await db
    .select({
      title: articles.title,
      textContent: articles.textContent,
      summary: articles.summary,
      embedding: articles.embedding,
    })
    .from(articles)
    .where(and(eq(articles.id, articleId), eq(articles.userId, userId)))
    .limit(1);

  if (!article) return null;

  const provider = getAIProvider();
  const embedder = getEmbedder();
  const graph = buildEnrichmentGraph({ provider, embedder });

  const final = await graph.invoke({
    title: article.title,
    text: article.textContent ?? "",
    summary: article.summary,
    tags: null,
    category: null,
    embedding: article.embedding,
  });

  // Persist only what changed/was produced.
  const update: Record<string, unknown> = {};
  const newSummary = !article.summary && final.summary;
  const newEmbedding = !article.embedding && final.embedding;
  const gotTags = Boolean(final.tags && final.tags.length > 0);
  const gotCategory = Boolean(final.category);

  if (newSummary) {
    update.summary = final.summary;
    update.summaryModel = provider ? `${provider.name}:${provider.model}` : null;
    update.summarizedAt = sql`now()`;
  }
  if (final.tags) update.tags = final.tags;
  if (final.category) update.category = final.category;
  if (newEmbedding) {
    update.embedding = final.embedding;
    update.embeddingModel = embedder ? `${embedder.name}:${embedder.model}` : null;
    update.embeddedAt = sql`now()`;
  }

  // Only mark "enriched" when something was actually produced, so a transient
  // model outage leaves the article pending for a later retry (Slice 9 queue).
  const produced = Boolean(newSummary || newEmbedding || gotTags || gotCategory);
  if (produced) {
    update.enrichedAt = sql`now()`;
    await db
      .update(articles)
      .set(update)
      .where(and(eq(articles.id, articleId), eq(articles.userId, userId)));
  }

  return {
    summary: final.summary ?? article.summary ?? null,
    tags: final.tags ?? [],
    category: final.category ?? null,
    embedded: Boolean(article.embedding || final.embedding),
  };
}

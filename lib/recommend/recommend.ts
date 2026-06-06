import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import {
  cosineSimilarity,
  weightedMean,
  engagementWeight,
  normalizeAffinity,
  recencyScore,
  blendScore,
  pickReason,
  isFeedbackExcluded,
  feedbackBoost,
} from "./score";

export interface Rec {
  id: string;
  title: string;
  source: string;
  excerpt: string | null;
  reason: string;
}

export interface Recommendations {
  continueReading: Rec[];
  recommended: Rec[];
}

const MAX_CONTINUE = 4;
const MAX_RECOMMENDED = 6;
const READ_THRESHOLD = 85;

function sourceOf(siteName: string | null, url: string): string {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

type Row = {
  id: string;
  title: string | null;
  url: string;
  siteName: string | null;
  excerpt: string | null;
  openCount: number;
  maxScrollPct: number;
  totalReadSeconds: number;
  embedding: number[] | null;
  createdAt: Date;
  lastOpenedAt: Date | null;
  recFeedback: string | null;
};

/**
 * Build the user's "For you" lists from STORED data only (no AI calls — fast to
 * render). Embeddings are populated separately by refreshRecommendationsAction.
 */
export async function getRecommendations(
  userId: string,
): Promise<Recommendations> {
  const rows: Row[] = await db
    .select({
      id: articles.id,
      title: articles.title,
      url: articles.url,
      siteName: articles.siteName,
      excerpt: articles.excerpt,
      openCount: articles.openCount,
      maxScrollPct: articles.maxScrollPct,
      totalReadSeconds: articles.totalReadSeconds,
      embedding: articles.embedding,
      createdAt: articles.createdAt,
      lastOpenedAt: articles.lastOpenedAt,
      recFeedback: articles.recFeedback,
    })
    .from(articles)
    .where(and(eq(articles.userId, userId), isNull(articles.deletedAt)));

  // Taste profile + source affinity from engaged articles.
  const engagedVectors: number[][] = [];
  const engagedWeights: number[] = [];
  const affinityRaw = new Map<string, number>();
  for (const r of rows) {
    // "More like this" feeds the taste profile even if the article is unopened.
    const w = engagementWeight(r) + feedbackBoost(r.recFeedback);
    if (w <= 0) continue;
    const source = sourceOf(r.siteName, r.url);
    affinityRaw.set(source, (affinityRaw.get(source) ?? 0) + w);
    if (r.embedding && r.embedding.length > 0) {
      engagedVectors.push(r.embedding);
      engagedWeights.push(w);
    }
  }
  const taste = weightedMean(engagedVectors, engagedWeights);
  const affinity = normalizeAffinity(affinityRaw);

  // Continue reading: opened but not finished, most-recently opened first.
  const continueReading: Rec[] = rows
    .filter((r) => r.openCount > 0 && r.maxScrollPct < READ_THRESHOLD)
    .sort(
      (a, b) =>
        (b.lastOpenedAt?.getTime() ?? 0) - (a.lastOpenedAt?.getTime() ?? 0),
    )
    .slice(0, MAX_CONTINUE)
    .map((r) => ({
      id: r.id,
      title: r.title || "Untitled",
      source: sourceOf(r.siteName, r.url),
      excerpt: r.excerpt,
      reason: "Continue reading",
    }));

  // Candidates: unread, not down-voted/hidden, newest-first (for recency).
  const candidates = rows
    .filter((r) => r.openCount === 0 && !isFeedbackExcluded(r.recFeedback))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const scored = candidates.map((r, index) => {
    const source = sourceOf(r.siteName, r.url);
    const sim =
      taste && r.embedding && r.embedding.length > 0
        ? (cosineSimilarity(r.embedding, taste) + 1) / 2
        : null;
    const parts = {
      sim,
      affinity: affinity.get(source) ?? 0,
      recency: recencyScore(index, candidates.length),
    };
    return {
      rec: {
        id: r.id,
        title: r.title || "Untitled",
        source,
        excerpt: r.excerpt,
        reason: pickReason(parts, source),
      },
      score: blendScore(parts),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const recommended = scored.slice(0, MAX_RECOMMENDED).map((s) => s.rec);

  return { continueReading, recommended };
}

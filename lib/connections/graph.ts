import { and, desc, eq, isNotNull, isNull, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { cosineSimilarity } from "@/lib/recommend/score";

export interface KnowledgeNode {
  id: string;
  title: string;
  source: string;
  category: string | null;
}

export interface KnowledgeEdge {
  from: KnowledgeNode;
  to: KnowledgeNode;
  score: number;
  reason: string;
}

export interface KnowledgeGraph {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
}

export interface ConnectionFilters {
  category?: string | null;
  source?: string | null;
  tag?: string | null;
}

function sourceOf(siteName: string | null, url: string): string {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export async function getKnowledgeConnections(
  userId: string,
  filters: ConnectionFilters = {},
  limit = 18,
): Promise<KnowledgeGraph> {
  const conds: SQL[] = [
    eq(articles.userId, userId),
    isNull(articles.deletedAt),
    isNotNull(articles.embedding),
  ];
  if (filters.category) conds.push(eq(articles.category, filters.category));
  if (filters.source) conds.push(eq(articles.siteName, filters.source));
  if (filters.tag)
    conds.push(sql`${articles.tags} @> ${JSON.stringify([filters.tag])}::jsonb`);

  const rows = await db
    .select({
      id: articles.id,
      title: articles.title,
      url: articles.url,
      siteName: articles.siteName,
      category: articles.category,
      tags: articles.tags,
      embedding: articles.embedding,
      createdAt: articles.createdAt,
    })
    .from(articles)
    .where(and(...conds))
    .orderBy(desc(articles.createdAt))
    .limit(80);

  const edges: KnowledgeEdge[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    for (let j = i + 1; j < rows.length; j += 1) {
      const left = rows[i];
      const right = rows[j];
      const score = cosineSimilarity(left.embedding ?? [], right.embedding ?? []);
      if (score < 0.72) continue;
      const sharedTags = (left.tags ?? []).filter((tag) =>
        (right.tags ?? []).includes(tag),
      );
      edges.push({
        from: {
          id: left.id,
          title: left.title || "Untitled",
          source: sourceOf(left.siteName, left.url),
          category: left.category,
        },
        to: {
          id: right.id,
          title: right.title || "Untitled",
          source: sourceOf(right.siteName, right.url),
          category: right.category,
        },
        score,
        reason:
          sharedTags.length > 0
            ? `Shared tags: ${sharedTags.slice(0, 3).join(", ")}`
            : left.category && left.category === right.category
              ? `Shared category: ${left.category}`
              : "Embedding similarity from article content",
      });
    }
  }

  const selectedEdges = edges.sort((a, b) => b.score - a.score).slice(0, limit);
  const nodeMap = new Map<string, KnowledgeNode>();
  for (const edge of selectedEdges) {
    nodeMap.set(edge.from.id, edge.from);
    nodeMap.set(edge.to.id, edge.to);
  }

  return { nodes: Array.from(nodeMap.values()), edges: selectedEdges };
}

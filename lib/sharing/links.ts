import { randomBytes } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles, shareLinks } from "@/lib/db/schema";

export interface PublicArticleShare {
  token: string;
  title: string;
  byline: string | null;
  source: string;
  url: string;
  summary: string | null;
  contentHtml: string | null;
  createdAt: Date;
}

function sourceOf(siteName: string | null, url: string): string {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export async function getOrCreateShareLink(
  articleId: string,
  userId: string,
): Promise<string | null> {
  const [article] = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(eq(articles.id, articleId), eq(articles.userId, userId), isNull(articles.deletedAt)))
    .limit(1);
  if (!article) return null;

  const [existing] = await db
    .select({ token: shareLinks.token })
    .from(shareLinks)
    .where(
      and(
        eq(shareLinks.articleId, articleId),
        eq(shareLinks.userId, userId),
        isNull(shareLinks.revokedAt),
      ),
    )
    .limit(1);
  if (existing) return existing.token;

  const token = randomBytes(18).toString("base64url");
  const [row] = await db
    .insert(shareLinks)
    .values({ articleId, userId, token })
    .returning({ token: shareLinks.token });
  return row.token;
}

export async function revokeShareLink(articleId: string, userId: string): Promise<void> {
  await db
    .update(shareLinks)
    .set({ revokedAt: new Date() })
    .where(and(eq(shareLinks.articleId, articleId), eq(shareLinks.userId, userId)));
}

export async function getShareForArticle(articleId: string, userId: string) {
  const [row] = await db
    .select({ token: shareLinks.token })
    .from(shareLinks)
    .where(
      and(
        eq(shareLinks.articleId, articleId),
        eq(shareLinks.userId, userId),
        isNull(shareLinks.revokedAt),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function getPublicShare(token: string): Promise<PublicArticleShare | null> {
  const [row] = await db
    .select({
      token: shareLinks.token,
      title: articles.title,
      byline: articles.byline,
      siteName: articles.siteName,
      url: articles.url,
      summary: articles.summary,
      contentHtml: articles.contentHtml,
      createdAt: shareLinks.createdAt,
    })
    .from(shareLinks)
    .innerJoin(articles, eq(articles.id, shareLinks.articleId))
    .where(and(eq(shareLinks.token, token), isNull(shareLinks.revokedAt), isNull(articles.deletedAt)))
    .limit(1);
  if (!row) return null;
  return {
    token: row.token,
    title: row.title || "Untitled",
    byline: row.byline,
    source: sourceOf(row.siteName, row.url),
    url: row.url,
    summary: row.summary,
    contentHtml: row.contentHtml,
    createdAt: row.createdAt,
  };
}

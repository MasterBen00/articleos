import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  articles,
  composeDocuments,
  composeVersions,
  type ComposeDocument,
  type ComposeVersion,
} from "@/lib/db/schema";

export interface ComposeDocumentListItem {
  id: string;
  title: string;
  kind: string;
  updatedAt: Date;
  isShared: boolean;
}

export async function listComposeDocuments(
  userId: string,
): Promise<ComposeDocumentListItem[]> {
  const rows = await db
    .select({
      id: composeDocuments.id,
      title: composeDocuments.title,
      kind: composeDocuments.kind,
      updatedAt: composeDocuments.updatedAt,
      shareToken: composeDocuments.shareToken,
      shareRevokedAt: composeDocuments.shareRevokedAt,
    })
    .from(composeDocuments)
    .where(eq(composeDocuments.userId, userId))
    .orderBy(desc(composeDocuments.updatedAt))
    .limit(30);

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    kind: row.kind,
    updatedAt: row.updatedAt,
    isShared: Boolean(row.shareToken && !row.shareRevokedAt),
  }));
}

export async function getComposeDocument(
  id: string,
  userId: string,
): Promise<{ document: ComposeDocument; versions: ComposeVersion[] } | null> {
  const [document] = await db
    .select()
    .from(composeDocuments)
    .where(and(eq(composeDocuments.id, id), eq(composeDocuments.userId, userId)))
    .limit(1);
  if (!document) return null;

  const versions = await db
    .select()
    .from(composeVersions)
    .where(
      and(eq(composeVersions.documentId, id), eq(composeVersions.userId, userId)),
    )
    .orderBy(desc(composeVersions.version));

  return { document, versions };
}

export async function getPublicComposeDocument(token: string) {
  const [document] = await db
    .select({
      title: composeDocuments.title,
      kind: composeDocuments.kind,
      currentContent: composeDocuments.currentContent,
      updatedAt: composeDocuments.updatedAt,
    })
    .from(composeDocuments)
    .where(
      and(
        eq(composeDocuments.shareToken, token),
        isNull(composeDocuments.shareRevokedAt),
      ),
    )
    .limit(1);
  return document ?? null;
}

export async function listComposeArticleOptions(userId: string) {
  const rows = await db
    .select({
      id: articles.id,
      title: articles.title,
      siteName: articles.siteName,
      url: articles.url,
    })
    .from(articles)
    .where(and(eq(articles.userId, userId), isNull(articles.deletedAt)))
    .orderBy(desc(articles.createdAt));

  return rows.map((article) => ({
    id: article.id,
    title: article.title ?? "Untitled",
    source: article.siteName ?? sourceOf(article.url),
  }));
}

function sourceOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

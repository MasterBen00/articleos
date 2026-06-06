"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";

const MAX_NOTE = 10000;
const MAX_TAG = 40;
const MAX_TAGS = 30;

function cleanTag(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().toLowerCase().slice(0, MAX_TAG);
}

async function ownedTags(
  articleId: string,
  userId: string,
): Promise<string[] | null> {
  const [row] = await db
    .select({ tags: articles.tags })
    .from(articles)
    .where(and(eq(articles.id, articleId), eq(articles.userId, userId)))
    .limit(1);
  return row ? (row.tags ?? []) : null;
}

/** Save (or clear) the user's freeform note on an article (Slice 20). */
export async function setArticleNote(
  articleId: string,
  note: string,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const trimmed = (note ?? "").trim().slice(0, MAX_NOTE) || null;
  await db
    .update(articles)
    .set({ note: trimmed })
    .where(and(eq(articles.id, articleId), eq(articles.userId, session.user.id)));
  revalidatePath(`/read/${articleId}`);
}

/** Add a manual tag to an article (Slice 20). */
export async function addArticleTag(
  articleId: string,
  tag: string,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const clean = cleanTag(tag);
  if (!clean) return;

  const tags = await ownedTags(articleId, session.user.id);
  if (tags === null || tags.includes(clean) || tags.length >= MAX_TAGS) return;

  await db
    .update(articles)
    .set({ tags: [...tags, clean] })
    .where(and(eq(articles.id, articleId), eq(articles.userId, session.user.id)));
  revalidatePath(`/read/${articleId}`);
}

/** Remove a tag from an article (Slice 20). */
export async function removeArticleTag(
  articleId: string,
  tag: string,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;

  const tags = await ownedTags(articleId, session.user.id);
  if (tags === null) return;

  await db
    .update(articles)
    .set({ tags: tags.filter((t) => t !== tag) })
    .where(and(eq(articles.id, articleId), eq(articles.userId, session.user.id)));
  revalidatePath(`/read/${articleId}`);
}

"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { articles, collections, collectionArticles } from "@/lib/db/schema";
import { cleanCollectionName } from "./collection-name";

async function ownsCollection(id: string, userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: collections.id })
    .from(collections)
    .where(and(eq(collections.id, id), eq(collections.userId, userId)))
    .limit(1);
  return Boolean(row);
}

/** Create a collection; returns its id (or null on invalid name). */
export async function createCollection(name: string): Promise<string | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const clean = cleanCollectionName(name);
  if (!clean) return null;
  const [row] = await db
    .insert(collections)
    .values({ userId: session.user.id, name: clean })
    .returning({ id: collections.id });
  revalidatePath("/collections");
  return row.id;
}

export async function renameCollection(id: string, name: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const clean = cleanCollectionName(name);
  if (!clean) return;
  await db
    .update(collections)
    .set({ name: clean })
    .where(and(eq(collections.id, id), eq(collections.userId, session.user.id)));
  revalidatePath("/collections");
  revalidatePath(`/collections/${id}`);
}

/** Delete a collection (its memberships cascade); returns to /collections. */
export async function deleteCollection(id: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await db
    .delete(collections)
    .where(and(eq(collections.id, id), eq(collections.userId, session.user.id)));
  revalidatePath("/collections");
  redirect("/collections");
}

/** Owner-scoped: keep only article ids that belong to the user. */
async function ownedArticleIds(
  ids: string[],
  userId: string,
): Promise<string[]> {
  const list = [...new Set(ids.filter(Boolean))].slice(0, 200);
  if (list.length === 0) return [];
  const rows = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(eq(articles.userId, userId), inArray(articles.id, list)));
  return rows.map((r) => r.id);
}

/** Add one article to a collection (both must belong to the user). */
export async function addToCollection(
  collectionId: string,
  articleId: string,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  if (!(await ownsCollection(collectionId, session.user.id))) return;
  const [owned] = await ownedArticleIds([articleId], session.user.id);
  if (!owned) return;
  await db
    .insert(collectionArticles)
    .values({ collectionId, articleId: owned })
    .onConflictDoNothing();
  revalidatePath(`/collections/${collectionId}`);
  revalidatePath(`/read/${articleId}`);
}

/** Remove one article from a collection. */
export async function removeFromCollection(
  collectionId: string,
  articleId: string,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  if (!(await ownsCollection(collectionId, session.user.id))) return;
  await db
    .delete(collectionArticles)
    .where(
      and(
        eq(collectionArticles.collectionId, collectionId),
        eq(collectionArticles.articleId, articleId),
      ),
    );
  revalidatePath(`/collections/${collectionId}`);
  revalidatePath(`/read/${articleId}`);
}

/** Bulk: add many articles to a collection (library selection). */
export async function bulkAddToCollection(
  collectionId: string,
  articleIds: string[],
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  if (!(await ownsCollection(collectionId, session.user.id))) return;
  const owned = await ownedArticleIds(articleIds, session.user.id);
  if (owned.length === 0) return;
  await db
    .insert(collectionArticles)
    .values(owned.map((articleId) => ({ collectionId, articleId })))
    .onConflictDoNothing();
  revalidatePath(`/collections/${collectionId}`);
  revalidatePath("/");
}

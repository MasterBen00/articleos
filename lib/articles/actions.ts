"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { clampSeconds, clampScrollPct } from "@/lib/reading/progress";

const READ_SCROLL = 85;

/** Owner-scoped update helper for the management actions below. */
async function updateOwned(
  id: string,
  values: Record<string, unknown>,
): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) return false;
  await db
    .update(articles)
    .set(values)
    .where(and(eq(articles.id, id), eq(articles.userId, session.user.id)));
  revalidatePath("/");
  revalidatePath(`/read/${id}`);
  return true;
}

/** Move an article to the trash (soft delete — reversible). */
export async function deleteArticle(id: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await db
    .update(articles)
    .set({ deletedAt: sql`now()` })
    .where(and(eq(articles.id, id), eq(articles.userId, session.user.id)));
  revalidatePath("/");
  revalidatePath(`/read/${id}`);
}

/** Restore an article from the trash. */
export async function restoreArticle(id: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await db
    .update(articles)
    .set({ deletedAt: null })
    .where(and(eq(articles.id, id), eq(articles.userId, session.user.id)));
  revalidatePath("/");
}

/** Permanently delete an article (only from the trash UI). */
export async function purgeArticle(id: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await db
    .delete(articles)
    .where(and(eq(articles.id, id), eq(articles.userId, session.user.id)));
  revalidatePath("/");
}

function ownedIds(ids: string[]): string[] {
  return [...new Set(ids.filter(Boolean))].slice(0, 200);
}

/** Bulk: move many articles to the trash. */
export async function bulkTrash(ids: string[]): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const list = ownedIds(ids);
  if (list.length === 0) return;
  await db
    .update(articles)
    .set({ deletedAt: sql`now()` })
    .where(and(eq(articles.userId, session.user.id), inArray(articles.id, list)));
  revalidatePath("/");
}

/** Bulk: archive or unarchive many articles. */
export async function bulkArchive(
  ids: string[],
  archived: boolean,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const list = ownedIds(ids);
  if (list.length === 0) return;
  await db
    .update(articles)
    .set({ isArchived: archived })
    .where(and(eq(articles.userId, session.user.id), inArray(articles.id, list)));
  revalidatePath("/");
}

/** Bulk: mark many articles read or unread. */
export async function bulkSetRead(ids: string[], read: boolean): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const list = ownedIds(ids);
  if (list.length === 0) return;
  const values = read
    ? {
        isRead: true,
        openCount: sql`greatest(${articles.openCount}, 1)`,
        maxScrollPct: READ_SCROLL,
        lastOpenedAt: sql`now()`,
      }
    : { isRead: false, openCount: 0, maxScrollPct: 0 };
  await db
    .update(articles)
    .set(values)
    .where(and(eq(articles.userId, session.user.id), inArray(articles.id, list)));
  revalidatePath("/");
}

export async function setArchived(id: string, archived: boolean): Promise<void> {
  await updateOwned(id, { isArchived: archived });
}

export async function setFavorite(id: string, favorite: boolean): Promise<void> {
  await updateOwned(id, { isFavorite: favorite });
}

/** Manually mark read: force the derived status to "read". */
export async function markRead(id: string): Promise<void> {
  await updateOwned(id, {
    isRead: true,
    openCount: sql`greatest(${articles.openCount}, 1)`,
    maxScrollPct: READ_SCROLL,
    lastOpenedAt: sql`now()`,
  });
}

/** Manually mark unread: reset the status-driving signals. */
export async function markUnread(id: string): Promise<void> {
  await updateOwned(id, {
    isRead: false,
    openCount: 0,
    maxScrollPct: 0,
  });
}

/**
 * Server Action: record that an article was opened (the "remember" step).
 *
 * Marks it read, sets `first_opened_at` once, updates `last_opened_at`, and
 * increments `open_count`. Scoped to the signed-in user so one user cannot
 * mutate another's reading memory. Unknown/foreign ids are a no-op.
 */
export async function markOpened(id: string): Promise<void> {
  // Verify auth inside the action — proxy matchers can skip Server Actions.
  const session = await auth();
  if (!session?.user?.id) return;

  await db
    .update(articles)
    .set({
      isRead: true,
      firstOpenedAt: sql`coalesce(${articles.firstOpenedAt}, now())`,
      lastOpenedAt: sql`now()`,
      openCount: sql`${articles.openCount} + 1`,
    })
    .where(and(eq(articles.id, id), eq(articles.userId, session.user.id)));
}

/**
 * Server Action: record incremental reading progress (Slice 4).
 *
 * Accumulates active reading seconds and keeps the furthest scroll depth. Inputs
 * are clamped server-side (the client is untrusted). Auth-scoped; unknown/foreign
 * ids are a no-op. Called frequently from the reader, so it does no revalidation.
 */
export async function recordReadingProgress(
  id: string,
  secondsDelta: number,
  scrollPct: number,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;

  const seconds = clampSeconds(secondsDelta);
  const scroll = clampScrollPct(scrollPct);
  if (seconds === 0 && scroll === 0) return;

  await db
    .update(articles)
    .set({
      totalReadSeconds: sql`${articles.totalReadSeconds} + ${seconds}`,
      maxScrollPct: sql`greatest(${articles.maxScrollPct}, ${scroll})`,
      lastOpenedAt: sql`now()`,
    })
    .where(and(eq(articles.id, id), eq(articles.userId, session.user.id)));
}

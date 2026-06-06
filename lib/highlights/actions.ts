"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { articles, highlights } from "@/lib/db/schema";
import { normalizeHighlightColor } from "./colors";

const MAX_QUOTE = 5000;

export type HighlightResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

/** Save a highlighted passage. Verifies the article belongs to the user. */
export async function addHighlight(
  articleId: string,
  quote: string,
  color?: string,
): Promise<HighlightResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Not signed in." };

  const text = (quote ?? "").trim().slice(0, MAX_QUOTE);
  if (!text) return { ok: false, error: "Nothing selected." };

  // Confirm ownership of the article before attaching a highlight.
  const [owned] = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(eq(articles.id, articleId), eq(articles.userId, session.user.id)))
    .limit(1);
  if (!owned) return { ok: false, error: "Article not found." };

  const [row] = await db
    .insert(highlights)
    .values({
      userId: session.user.id,
      articleId,
      quote: text,
      color: normalizeHighlightColor(color),
    })
    .returning({ id: highlights.id });

  revalidatePath(`/read/${articleId}`);
  return { ok: true, id: row.id };
}

export async function updateHighlightNote(
  id: string,
  note: string,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const trimmed = (note ?? "").trim().slice(0, MAX_QUOTE) || null;
  await db
    .update(highlights)
    .set({ note: trimmed })
    .where(and(eq(highlights.id, id), eq(highlights.userId, session.user.id)));
}

export async function deleteHighlight(id: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await db
    .delete(highlights)
    .where(and(eq(highlights.id, id), eq(highlights.userId, session.user.id)));
}

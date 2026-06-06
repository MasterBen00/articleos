"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { getEmbedder } from "@/lib/ai/config";
import { truncateForModel } from "@/lib/ai/summarize";
import { AIError } from "@/lib/ai/errors";

export type RefreshResult =
  | { ok: true; embedded: number }
  | { ok: false; error: string };

// Bound work per click so a large library doesn't hang one request.
const BATCH = 25;

/**
 * Server Action: embed the user's articles that lack an embedding (capped per
 * call), enabling content-based recommendations. Auth-scoped. Degrades to a
 * friendly message when embeddings aren't configured.
 */
export async function refreshRecommendationsAction(): Promise<RefreshResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  const embedder = getEmbedder();
  if (!embedder) {
    return {
      ok: false,
      error:
        "Embeddings aren't configured. Set AI_EMBED_MODEL (e.g. nomic-embed-text) — see docs/setup.md. Recommendations still use your reading habits meanwhile.",
    };
  }

  const pending = await db
    .select({
      id: articles.id,
      title: articles.title,
      textContent: articles.textContent,
    })
    .from(articles)
    .where(
      and(
        eq(articles.userId, session.user.id),
        isNull(articles.embedding),
        isNull(articles.deletedAt),
      ),
    )
    .limit(BATCH);

  if (pending.length === 0) return { ok: true, embedded: 0 };

  const texts = pending.map((p) =>
    truncateForModel(`${p.title ?? ""}\n\n${p.textContent ?? ""}`, 8000),
  );

  let vectors: number[][];
  try {
    vectors = await embedder.embed(texts);
  } catch (err) {
    if (err instanceof AIError) return { ok: false, error: err.message };
    console.error("refreshRecommendations embed failed:", err);
    return { ok: false, error: "Couldn't generate embeddings. Try again." };
  }

  const model = `${embedder.name}:${embedder.model}`;
  for (let i = 0; i < pending.length; i++) {
    await db
      .update(articles)
      .set({
        embedding: vectors[i],
        embeddingModel: model,
        embeddedAt: sql`now()`,
      })
      .where(
        and(
          eq(articles.id, pending[i].id),
          eq(articles.userId, session.user.id),
        ),
      );
  }

  revalidatePath("/");
  return { ok: true, embedded: pending.length };
}

export type RecFeedback = "more" | "less" | "hidden";

/**
 * Server Action: record recommendation feedback for an article (Slice 17).
 * Selecting the active value again clears it (toggle off).
 */
export async function setRecFeedbackAction(
  articleId: string,
  feedback: RecFeedback,
): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;

  const [current] = await db
    .select({ recFeedback: articles.recFeedback })
    .from(articles)
    .where(and(eq(articles.id, articleId), eq(articles.userId, session.user.id)))
    .limit(1);
  if (!current) return;

  const next = current.recFeedback === feedback ? null : feedback;
  await db
    .update(articles)
    .set({ recFeedback: next })
    .where(and(eq(articles.id, articleId), eq(articles.userId, session.user.id)));

  revalidatePath("/");
}

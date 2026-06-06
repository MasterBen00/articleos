"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { actorForUser } from "@/lib/rate-limit/actors";
import { enforceRateLimit } from "@/lib/rate-limit/core";
import { RATE_LIMITS } from "@/lib/rate-limit/policies";
import { getAIProvider } from "./config";
import { summarizeArticle } from "./summarize";
import { AIError } from "./errors";

export type GenerateSummaryResult =
  | { ok: true; summary: string }
  | { ok: false; error: string };

/**
 * Server Action: generate and persist a summary for one of the user's articles.
 *
 * Auth-scoped (proxy can skip Server Actions). Never throws to the client —
 * returns a friendly error if AI is unconfigured or the provider fails, so
 * reading is never blocked.
 */
export async function generateSummaryAction(
  _prev: GenerateSummaryResult | null,
  articleId: string,
): Promise<GenerateSummaryResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "You must be signed in." };
  }

  try {
    await enforceRateLimit(
      await actorForUser(session.user.id),
      RATE_LIMITS.summary,
    );
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const provider = getAIProvider();
  if (!provider) {
    return {
      ok: false,
      error:
        "AI is not configured. Set AI_MODEL (and run a local model) — see docs/setup.md.",
    };
  }

  // Load the article scoped to the user.
  const [article] = await db
    .select({
      title: articles.title,
      textContent: articles.textContent,
    })
    .from(articles)
    .where(and(eq(articles.id, articleId), eq(articles.userId, session.user.id)))
    .limit(1);

  if (!article) {
    return { ok: false, error: "Article not found." };
  }

  try {
    const summary = await summarizeArticle(provider, article);
    await db
      .update(articles)
      .set({
        summary,
        summaryModel: `${provider.name}:${provider.model}`,
        summarizedAt: sql`now()`,
      })
      .where(
        and(eq(articles.id, articleId), eq(articles.userId, session.user.id)),
      );

    revalidatePath(`/read/${articleId}`);
    return { ok: true, summary };
  } catch (err) {
    if (err instanceof AIError) {
      return { ok: false, error: err.message };
    }
    console.error("generateSummaryAction failed:", err);
    return { ok: false, error: "Couldn't generate a summary. Try again." };
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { isAIConfigured } from "@/lib/ai/config";
import { actorForUser } from "@/lib/rate-limit/actors";
import { enforceRateLimit } from "@/lib/rate-limit/core";
import { RATE_LIMITS } from "@/lib/rate-limit/policies";
import { enrichArticle, type EnrichResult } from "./enrich";

export type EnrichActionResult =
  | { ok: true; result: EnrichResult }
  | { ok: false; error: string };

/**
 * Server Action: run the enrichment workflow on an article (auth-scoped).
 * Friendly error when AI is unconfigured; never throws to the client.
 */
export async function enrichArticleAction(
  _prev: EnrichActionResult | null,
  articleId: string,
): Promise<EnrichActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  try {
    await enforceRateLimit(
      await actorForUser(session.user.id),
      RATE_LIMITS.enrich,
    );
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  if (!isAIConfigured()) {
    return {
      ok: false,
      error:
        "AI is not configured. Set AI_MODEL (and run a local model) — see docs/setup.md.",
    };
  }

  try {
    const result = await enrichArticle(articleId, session.user.id);
    if (!result) return { ok: false, error: "Article not found." };
    revalidatePath(`/read/${articleId}`);
    revalidatePath("/");
    return { ok: true, result };
  } catch (err) {
    console.error("enrichArticleAction failed:", err);
    return { ok: false, error: "Couldn't analyze this article. Try again." };
  }
}

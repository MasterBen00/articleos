"use server";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { getAIProvider } from "@/lib/ai/config";
import { AIError } from "@/lib/ai/errors";
import { actorForUser } from "@/lib/rate-limit/actors";
import { enforceRateLimit } from "@/lib/rate-limit/core";
import { RATE_LIMITS } from "@/lib/rate-limit/policies";
import { buildComposePrompt, isComposeKind } from "./prompt";

export type ComposeResult =
  | { ok: true; output: string; kind: string; articleIds: string[] }
  | { ok: false; error: string };

/** Generate an outline / synthesis / comparison from selected articles. */
export async function composeAction(
  kind: string,
  articleIds: string[],
): Promise<ComposeResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };
  if (!isComposeKind(kind)) return { ok: false, error: "Unknown action." };

  const ids = articleIds.filter(Boolean).slice(0, 10);
  if (ids.length === 0) {
    return { ok: false, error: "Select at least one article." };
  }
  if (kind !== "outline" && ids.length < 2) {
    return { ok: false, error: "Select at least two articles for that." };
  }

  try {
    await enforceRateLimit(await actorForUser(session.user.id), RATE_LIMITS.digest);
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  const provider = getAIProvider();
  if (!provider) {
    return {
      ok: false,
      error: "AI is not configured. Set AI_MODEL — see docs/setup.md.",
    };
  }

  const rows = await db
    .select({
      title: articles.title,
      textContent: articles.textContent,
    })
    .from(articles)
    .where(
      and(
        eq(articles.userId, session.user.id),
        inArray(articles.id, ids),
        isNull(articles.deletedAt),
      ),
    );

  if (rows.length === 0) return { ok: false, error: "Articles not found." };

  const messages = buildComposePrompt(
    kind,
    rows.map((r) => ({ title: r.title ?? "Untitled", text: r.textContent ?? "" })),
  );

  try {
    const output = await provider.complete(messages, {
      temperature: 0.3,
      maxTokens: 700,
    });
    return { ok: true, output, kind, articleIds: ids };
  } catch (err) {
    if (err instanceof AIError) return { ok: false, error: err.message };
    console.error("composeAction failed:", err);
    return { ok: false, error: "Couldn't generate that. Try again." };
  }
}

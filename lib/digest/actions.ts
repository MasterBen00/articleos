"use server";

import { auth } from "@/auth";
import { getAIProvider } from "@/lib/ai/config";
import { AIError } from "@/lib/ai/errors";
import { actorForUser } from "@/lib/rate-limit/actors";
import { enforceRateLimit } from "@/lib/rate-limit/core";
import { RATE_LIMITS } from "@/lib/rate-limit/policies";
import { getRecentForDigest, buildDigestPrompt } from "./digest";
import { DEFAULT_DIGEST_FILTERS, type DigestFilters } from "./filters";

export type DigestResult =
  | { ok: true; overview: string }
  | { ok: false; error: string };

/** Generate a short AI overview of the user's filtered recent articles.
 * `filters` is bound on the client so the overview matches the visible list. */
export async function generateDigestAction(
  filters: DigestFilters = DEFAULT_DIGEST_FILTERS,
  _prev: DigestResult | null = null,
): Promise<DigestResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  try {
    await enforceRateLimit(
      await actorForUser(session.user.id),
      RATE_LIMITS.digest,
    );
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

  const items = await getRecentForDigest(session.user.id, filters);
  if (items.length === 0) {
    return { ok: false, error: "No matching articles to summarize." };
  }

  try {
    const overview = await provider.complete(buildDigestPrompt(items), {
      temperature: 0.3,
      maxTokens: 250,
    });
    return { ok: true, overview };
  } catch (err) {
    if (err instanceof AIError) return { ok: false, error: err.message };
    console.error("generateDigestAction failed:", err);
    return { ok: false, error: "Couldn't generate the digest. Try again." };
  }
}

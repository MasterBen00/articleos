"use server";

import { auth } from "@/auth";
import { getAIProvider } from "@/lib/ai/config";
import { AIError } from "@/lib/ai/errors";
import { getRecentForDigest, buildDigestPrompt } from "./digest";

export type DigestResult =
  | { ok: true; overview: string }
  | { ok: false; error: string };

/** Generate a short AI overview of the user's recent unread articles. */
export async function generateDigestAction(
  _prev: DigestResult | null,
): Promise<DigestResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  const provider = getAIProvider();
  if (!provider) {
    return {
      ok: false,
      error: "AI is not configured. Set AI_MODEL — see docs/setup.md.",
    };
  }

  const items = await getRecentForDigest(session.user.id);
  if (items.length === 0) {
    return { ok: false, error: "No recent unread articles to summarize." };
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

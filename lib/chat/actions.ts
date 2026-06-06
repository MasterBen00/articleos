"use server";

import { auth } from "@/auth";
import { getAIProvider } from "@/lib/ai/config";
import { AIError } from "@/lib/ai/errors";
import { actorForUser } from "@/lib/rate-limit/actors";
import { enforceRateLimit } from "@/lib/rate-limit/core";
import { RATE_LIMITS } from "@/lib/rate-limit/policies";
import { retrieveContext } from "./retrieve";
import { buildChatPrompt } from "./prompt";

export interface ChatSource {
  id: string;
  title: string;
  source: string;
}

export type AskResult =
  | { ok: true; answer: string; sources: ChatSource[] }
  | { ok: false; error: string };

/** RAG: retrieve relevant saved articles and answer the question with citations. */
export async function askLibraryAction(
  _prev: AskResult | null,
  formData: FormData,
): Promise<AskResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "You must be signed in." };

  const question = String(formData.get("question") ?? "").trim();
  if (!question) return { ok: false, error: "Ask a question first." };

  try {
    await enforceRateLimit(await actorForUser(session.user.id), RATE_LIMITS.ask);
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

  const contexts = await retrieveContext(session.user.id, question);
  if (contexts.length === 0) {
    return {
      ok: true,
      answer: "I couldn't find anything in your library about that yet.",
      sources: [],
    };
  }

  try {
    const answer = await provider.complete(buildChatPrompt(question, contexts), {
      temperature: 0.2,
      maxTokens: 400,
    });
    return {
      ok: true,
      answer,
      sources: contexts.map((c) => ({ id: c.id, title: c.title, source: c.source })),
    };
  } catch (err) {
    if (err instanceof AIError) return { ok: false, error: err.message };
    console.error("askLibraryAction failed:", err);
    return { ok: false, error: "Couldn't answer that. Try again." };
  }
}

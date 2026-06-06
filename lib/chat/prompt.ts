import type { ChatMessage } from "@/lib/ai/types";

export interface RetrievedContext {
  id: string;
  title: string;
  source: string;
  snippet: string;
}

/**
 * Build a RAG prompt: answer using only the retrieved snippets, citing them as
 * [n]. Pure (no I/O), so it's unit-testable.
 */
export function buildChatPrompt(
  question: string,
  contexts: RetrievedContext[],
): ChatMessage[] {
  const sources = contexts
    .map((c, i) => `[${i + 1}] ${c.title} (${c.source}): ${c.snippet}`)
    .join("\n\n");
  return [
    {
      role: "system",
      content:
        "You answer questions using ONLY the provided sources from the user's " +
        "saved reading. Cite sources inline as [1], [2], etc. If the sources " +
        "don't contain the answer, say you don't have enough saved reading on " +
        "that. Be concise (2-5 sentences).",
    },
    {
      role: "user",
      content: `Question: ${question}\n\nSources:\n${sources}`,
    },
  ];
}

import type { ChatMessage } from "@/lib/ai/types";

export interface RetrievedContext {
  id: string;
  title: string;
  source: string;
  snippet: string;
}

export interface ChatHistoryTurn {
  question: string;
  answer: string;
}

export function buildChatPrompt(
  question: string,
  contexts: RetrievedContext[],
  history: ChatHistoryTurn[] = [],
): ChatMessage[] {
  const sources = contexts
    .map((context, index) => {
      return `[${index + 1}] ${context.title} (${context.source}): ${context.snippet}`;
    })
    .join("\n\n");

  const conversation = history
    .map(
      (turn, index) =>
        `Turn ${index + 1} question: ${turn.question}\nTurn ${index + 1} answer: ${turn.answer}`,
    )
    .join("\n\n");

  return [
    {
      role: "system",
      content:
        "You answer questions using only the saved-reading sources provided. " +
        "Cite sources inline as [1], [2], and so on. If the sources do not " +
        "contain the answer, say you do not have enough saved reading on that. " +
        "Be concise and preserve follow-up context when the conversation is provided.",
    },
    {
      role: "user",
      content: [
        conversation ? `Conversation so far:\n${conversation}` : null,
        `Question: ${question}`,
        `Sources:\n${sources}`,
      ]
        .filter(Boolean)
        .join("\n\n"),
    },
  ];
}

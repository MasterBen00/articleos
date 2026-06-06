import type { AIProvider, ChatMessage } from "./types";

// Local models have limited context; cap the text we send.
const MAX_CHARS = 12_000;

const SYSTEM_PROMPT =
  "You are a concise summarizer. Summarize the article in 2-4 sentences, " +
  "capturing the main point and key takeaways. Use plain text, no preamble, " +
  "no markdown headings, no bullet points.";

/** Truncate on a word boundary so we don't cut mid-word. */
export function truncateForModel(text: string, maxChars = MAX_CHARS): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const slice = trimmed.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(" ");
  return (lastSpace > 0 ? slice.slice(0, lastSpace) : slice) + "…";
}

export function buildSummaryMessages(input: {
  title: string | null;
  text: string;
}): ChatMessage[] {
  const title = input.title?.trim() || "Untitled";
  const body = truncateForModel(input.text);
  return [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Title: ${title}\n\nArticle:\n${body}`,
    },
  ];
}

/** Generate a summary for an article using the given provider. */
export async function summarizeArticle(
  provider: AIProvider,
  article: { title: string | null; textContent: string | null },
): Promise<string> {
  const messages = buildSummaryMessages({
    title: article.title,
    text: article.textContent ?? "",
  });
  return provider.complete(messages, { temperature: 0.2, maxTokens: 300 });
}

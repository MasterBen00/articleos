import type { AIProvider, ChatMessage } from "./types";

// Local models have limited context; cap the text we send.
const MAX_CHARS = 12_000;

export type SummaryStyle = "brief" | "detailed" | "eli5";

const SYSTEM_PROMPTS: Record<SummaryStyle, string> = {
  brief:
  "You are a concise summarizer. Summarize the article in 2-4 sentences, " +
  "capturing the main point and key takeaways. Use plain text, no preamble, " +
  "no markdown headings, no bullet points.",
  detailed:
    "You are a careful reading assistant. Summarize the article in 5-7 concise bullet points, covering the thesis, evidence, implications, and any caveats. Use plain Markdown bullets only.",
  eli5:
    "Explain the article like the reader is new to the topic. Use simple words, short sentences, and one concrete analogy if helpful. Keep it under 180 words.",
};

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
  style?: SummaryStyle;
}): ChatMessage[] {
  const title = input.title?.trim() || "Untitled";
  const body = truncateForModel(input.text);
  return [
    { role: "system", content: SYSTEM_PROMPTS[input.style ?? "brief"] },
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
  style: SummaryStyle = "brief",
): Promise<string> {
  const messages = buildSummaryMessages({
    title: article.title,
    text: article.textContent ?? "",
    style,
  });
  return provider.complete(messages, {
    temperature: style === "eli5" ? 0.35 : 0.2,
    maxTokens: style === "detailed" ? 500 : 300,
  });
}

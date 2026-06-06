import type { ChatMessage } from "@/lib/ai/types";

export interface DigestItem {
  id: string;
  title: string;
  source: string;
  summary: string | null;
  category: string | null;
  tags: string[] | null;
}

/** Prompt for a short thematic overview of the digest items (pure, no I/O). */
export function buildDigestPrompt(items: DigestItem[]): ChatMessage[] {
  const lines = items
    .map((it, i) => {
      const meta = it.category ? ` [${it.category}]` : "";
      const sum = it.summary ? ` — ${it.summary}` : "";
      return `${i + 1}. ${it.title}${meta} (${it.source})${sum}`;
    })
    .join("\n");
  return [
    {
      role: "system",
      content:
        "You write a brief reading digest. Given a list of unread articles, " +
        "write 2-4 sentences highlighting the main themes and what's worth " +
        "reading first. Plain text, no lists, no preamble.",
    },
    { role: "user", content: `My unread articles:\n${lines}` },
  ];
}

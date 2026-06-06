import type { ChatMessage } from "@/lib/ai/types";
import { truncateForModel } from "@/lib/ai/summarize";

export const CATEGORIES = [
  "News",
  "Tutorial",
  "Opinion",
  "Research",
  "Review",
  "Interview",
  "Reference",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export function buildClassifyPrompt(input: {
  title: string | null;
  text: string;
}): ChatMessage[] {
  const title = input.title?.trim() || "Untitled";
  const body = truncateForModel(input.text, 6000);
  return [
    {
      role: "system",
      content:
        "Classify the article into exactly one category from this list: " +
        CATEGORIES.join(", ") +
        ". Reply with ONLY the single category word, nothing else.",
    },
    { role: "user", content: `Title: ${title}\n\nArticle:\n${body}` },
  ];
}

/**
 * Map model output to one of CATEGORIES (case-insensitive, substring-tolerant).
 * Defaults to "Other" when no category is recognized.
 */
export function parseCategory(text: string): Category {
  const t = text.toLowerCase();
  for (const c of CATEGORIES) {
    if (c === "Other") continue;
    if (t.includes(c.toLowerCase())) return c;
  }
  return "Other";
}

import type { ChatMessage } from "@/lib/ai/types";

export const COMPOSE_KINDS = ["outline", "synthesis", "compare"] as const;
export type ComposeKind = (typeof COMPOSE_KINDS)[number];

export function isComposeKind(value: unknown): value is ComposeKind {
  return (
    typeof value === "string" && (COMPOSE_KINDS as readonly string[]).includes(value)
  );
}

export interface ComposeArticle {
  title: string;
  text: string;
}

const INSTRUCTION: Record<ComposeKind, string> = {
  outline:
    "You write clear, hierarchical outlines. Produce a Markdown outline of the " +
    "key points across the provided article(s), grouped logically with headings " +
    "and nested bullets. Be faithful to the sources; do not invent facts.",
  synthesis:
    "You synthesize multiple sources into one coherent topic summary. Write a " +
    "concise Markdown brief that integrates the common themes, notes points of " +
    "agreement and disagreement, and cites article titles inline. Use only the " +
    "provided sources.",
  compare:
    "You compare sources. Produce a Markdown comparison (a short intro plus a " +
    "table or sectioned bullets) covering how the provided articles differ and " +
    "overlap on the main points. Use only the provided sources.",
};

// Keep each article's text bounded so the prompt fits typical local-model limits.
const PER_ARTICLE_CHARS = 4000;

/** Build a compose prompt over the selected articles for the given kind. */
export function buildComposePrompt(
  kind: ComposeKind,
  articles: ComposeArticle[],
): ChatMessage[] {
  const body = articles
    .map((a, i) => {
      const text = (a.text ?? "").slice(0, PER_ARTICLE_CHARS);
      return `--- Article ${i + 1}: ${a.title} ---\n${text}`;
    })
    .join("\n\n");

  return [
    { role: "system", content: INSTRUCTION[kind] },
    {
      role: "user",
      content: `Sources:\n\n${body}`,
    },
  ];
}

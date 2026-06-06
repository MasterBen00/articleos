import type { ChatMessage } from "@/lib/ai/types";
import { extractJson } from "@/lib/ai/json";
import { truncateForModel } from "@/lib/ai/summarize";

const MAX_TAGS = 6;

export function buildTagPrompt(input: {
  title: string | null;
  text: string;
}): ChatMessage[] {
  const title = input.title?.trim() || "Untitled";
  const body = truncateForModel(input.text, 8000);
  return [
    {
      role: "system",
      content:
        "You extract topical tags. Reply with ONLY a JSON array of 3-6 short, " +
        'lowercase tag strings, e.g. ["machine learning","startups"]. No prose.',
    },
    { role: "user", content: `Title: ${title}\n\nArticle:\n${body}` },
  ];
}

/**
 * Parse a tag list from model output: tolerant of JSON arrays, fenced blocks, or
 * comma-separated fallback. Cleans, lowercases, dedupes, and caps the count.
 */
export function parseTags(text: string): string[] {
  let raw: unknown = extractJson(text);
  if (!Array.isArray(raw)) {
    // Fallback: comma/newline-separated.
    raw = text
      .replace(/```[\s\S]*?```/g, "")
      .split(/[,\n]/)
      .map((s) => s.replace(/^["'\-\s]+|["'\s]+$/g, ""));
  }

  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw as unknown[]) {
    if (typeof item !== "string") continue;
    const tag = item.trim().toLowerCase().replace(/\s+/g, " ");
    if (!tag || tag.length > 40 || seen.has(tag)) continue;
    seen.add(tag);
    out.push(tag);
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

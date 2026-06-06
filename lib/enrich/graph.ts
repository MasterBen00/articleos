import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import type { AIProvider } from "@/lib/ai/types";
import type { Embedder } from "@/lib/ai/embeddings";
import { summarizeArticle, truncateForModel } from "@/lib/ai/summarize";
import { buildTagPrompt, parseTags } from "./tags";
import { buildClassifyPrompt, parseCategory } from "./classify";

/** Graph state. Initialized from the article so completed steps are skipped. */
const EnrichState = Annotation.Root({
  title: Annotation<string | null>(),
  text: Annotation<string>(),
  summary: Annotation<string | null>(),
  tags: Annotation<string[] | null>(),
  category: Annotation<string | null>(),
  embedding: Annotation<number[] | null>(),
});

export type EnrichStateType = typeof EnrichState.State;

export interface EnrichDeps {
  provider: AIProvider | null;
  embedder: Embedder | null;
}

/**
 * Build the enrichment workflow: summarize -> tag -> classify -> embed.
 * Each node is best-effort and a no-op when its dependency is missing or the
 * value already exists, so the graph degrades gracefully and re-runs cheaply.
 */
export function buildEnrichmentGraph({ provider, embedder }: EnrichDeps) {
  async function summarize(
    state: EnrichStateType,
  ): Promise<Partial<EnrichStateType>> {
    if (state.summary || !provider) return {};
    try {
      const summary = await summarizeArticle(provider, {
        title: state.title,
        textContent: state.text,
      });
      return { summary };
    } catch {
      return {};
    }
  }

  async function tag(
    state: EnrichStateType,
  ): Promise<Partial<EnrichStateType>> {
    if (!provider) return {};
    try {
      const out = await provider.complete(
        buildTagPrompt({ title: state.title, text: state.text }),
        { temperature: 0 },
      );
      return { tags: parseTags(out) };
    } catch {
      return {};
    }
  }

  async function classify(
    state: EnrichStateType,
  ): Promise<Partial<EnrichStateType>> {
    if (!provider) return {};
    try {
      const out = await provider.complete(
        buildClassifyPrompt({ title: state.title, text: state.text }),
        { temperature: 0, maxTokens: 8 },
      );
      return { category: parseCategory(out) };
    } catch {
      return {};
    }
  }

  async function embed(
    state: EnrichStateType,
  ): Promise<Partial<EnrichStateType>> {
    if (state.embedding || !embedder) return {};
    try {
      const input = truncateForModel(`${state.title ?? ""}\n${state.text}`, 8000);
      const [vec] = await embedder.embed([input]);
      return { embedding: vec ?? null };
    } catch {
      return {};
    }
  }

  return new StateGraph(EnrichState)
    .addNode("summarize", summarize)
    .addNode("tag", tag)
    .addNode("classify", classify)
    .addNode("embed", embed)
    .addEdge(START, "summarize")
    .addEdge("summarize", "tag")
    .addEdge("tag", "classify")
    .addEdge("classify", "embed")
    .addEdge("embed", END)
    .compile();
}

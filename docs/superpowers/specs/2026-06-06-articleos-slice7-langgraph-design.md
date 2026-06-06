# ArticleOS — Slice 7 Design (LangGraph Enrichment Workflows)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions: "impl slice 7 fully, don't ask")

## Goal

A multi-step AI enrichment pipeline that, for an article, runs
**summarize → tag → classify → embed** as a LangGraph workflow, persisting the
results. Chains the AI layer (Slice 3 summarize, Slice 5 embed) and adds tags +
category.

## Decisions (autonomous, with rationale)

| Area | Decision | Why |
|------|----------|-----|
| Orchestrator | `@langchain/langgraph` `StateGraph` | The declared stack; declarative, checkpointable, supports future branching |
| Model binding | Each node calls our `lib/ai` (provider/embedder) | Keeps local-first + provider-agnostic; LangGraph orchestrates, doesn't bind a model |
| Structured output | Prompt for JSON + robust `extractJson` parse + validate | No new LLM SDK; tolerant of messy local-model output |
| Trigger | On-demand "Analyze with AI" button in the reader | Consistent with on-demand AI (ADR-0014); never blocks ingestion |
| Idempotence | Nodes skip work already present (summary/embedding); tags/category overwrite | Cheap re-runs; fills only what's missing |
| Resilience | Each node best-effort; missing provider/embedder ⇒ node no-ops | Degrades gracefully when AI unconfigured |

## Architecture

```
lib/ai/json.ts          extractJson(text) — pull the first JSON value (handles
                        ```json fences); pure, tested
lib/enrich/
  tags.ts               CATEGORY list is in classify.ts; here: buildTagPrompt,
                        parseTags(text) -> string[] (dedup, cap, clean)
  classify.ts           CATEGORIES, buildClassifyPrompt, parseCategory(text)
                        -> one of CATEGORIES
  graph.ts              buildEnrichmentGraph({provider, embedder}) -> compiled
                        StateGraph(summarize -> tag -> classify -> embed)
  enrich.ts             enrichArticle(articleId, userId) — load (scoped), run the
                        graph, persist summary/tags/category/embedding/enrichedAt
  actions.ts            enrichArticleAction(prev, articleId) (auth-scoped)

app/(app)/read/[id]/insights.tsx   Client: shows summary + category + tags, with
  one "Analyze with AI" button (useActionState -> enrichArticleAction). Replaces
  the summary-only panel.
app/components/article-card.tsx    Shows a category badge + up to 2 tags.
lib/articles/queries.ts            ArticleSummary gains category, tags.
```

### Graph state (Annotation.Root)

`articleId, title, text, summary, tags, category, embedding` — initialized from
the article so already-done steps are skipped. Nodes return partial state.

### Nodes

- **summarize**: if `summary` set or no provider → no-op; else `summarizeArticle`.
- **tag**: provider `complete(buildTagPrompt)` → `parseTags` (≤6 tags).
- **classify**: provider `complete(buildClassifyPrompt)` → `parseCategory`
  (constrained to CATEGORIES; default "Other").
- **embed**: if `embedding` set or no embedder → no-op; else embed `title+text`.

## Database changes

`articles`: add `tags jsonb` (string[]), `category text`,
`enriched_at timestamptz` (all nullable).

## Testing

- Unit: `lib/ai/json.test.ts` (fenced/bare/array/invalid); `lib/enrich/tags.test.ts`
  (parse: dedup/cap/clean, prompt includes title); `lib/enrich/classify.test.ts`
  (maps to allowed category, defaults to Other).
- E2E (`scripts/verify-slice7.ts`): mock chat (returns a summary, a JSON tag list,
  a category) + mock embeddings server; run the REAL compiled graph via
  `enrichArticle`; assert summary/tags/category/embedding persisted; re-run is
  idempotent for summary/embedding; per-user scoping (foreign id enriches nothing).
- Build/lint/typecheck; reader renders the insights panel (HTTP 200).

## Out of scope (Slice 7)

Background/auto enrichment at ingestion, checkpoint persistence/resume, parallel
fan-out nodes, human-in-the-loop, tag-based recommendation re-ranking (could reuse
tags later), multi-article batch UI.

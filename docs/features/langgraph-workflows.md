# LangGraph Enrichment Workflows

## Status

Completed (Slice 7)

## Purpose

A multi-step AI enrichment pipeline that, for an article, runs
**summarize → tag → classify → embed** as a LangGraph workflow and persists the
results. Chains the AI layer (summarize, embed) and adds tags + category.

## Requirements

- Orchestrate the four steps as a graph.
- Each node uses the existing `lib/ai` provider/embedder (local-first).
- Best-effort + idempotent: skip steps already done; tolerate missing AI.
- Structured outputs (tags array, single category) parsed robustly.
- On-demand trigger; results shown in the reader and library; per-user scoped.

## Technical Design

- **Orchestrator**: `@langchain/langgraph` `StateGraph`.
- **`lib/ai/json.ts`**: `extractJson` — tolerant JSON extraction from model text.
- **`lib/enrich/tags.ts`**: `buildTagPrompt`, `parseTags` (JSON/fence/CSV → ≤6
  clean, lowercased, deduped tags).
- **`lib/enrich/classify.ts`**: `CATEGORIES`, `buildClassifyPrompt`,
  `parseCategory` (maps to one allowed category; defaults "Other").
- **`lib/enrich/graph.ts`**: `buildEnrichmentGraph({provider, embedder})` —
  `StateGraph` with nodes summarize → tag → classify → embed. Each node no-ops
  when its dependency is missing or the value already exists.
- **`lib/enrich/enrich.ts`**: `enrichArticle(articleId, userId)` — load (scoped),
  build the graph from current config, `invoke`, persist
  summary/tags/category/embedding + `enriched_at` (+ model provenance).
- **`lib/enrich/actions.ts`**: `enrichArticleAction` (auth-scoped, friendly error
  when AI unconfigured).
- **UI**: `app/(app)/read/[id]/insights.tsx` — "AI insights" panel (summary +
  category badge + tag chips) with one "Analyze with AI" / "Re-analyze" button
  (replaces the summary-only panel). `article-card.tsx` shows category + 2 tags.

## Completed Work

- Graph + nodes; structured-output parsers; on-demand action; reader + card UI.
- Unit tests: `lib/ai/json.test.ts`, `lib/enrich/tags.test.ts`,
  `lib/enrich/classify.test.ts`.
- E2E (`scripts/verify-slice7.ts`): runs the REAL compiled graph against mock
  chat + embeddings; asserts summary/tags/category/embedding persisted,
  re-run idempotent for summary/embedding, per-user scoping.
- Bonus: ran the real graph against local Ollama (gemma4) — produced category +
  tags (summary skipped on a cold-start timeout, demonstrating graceful
  degradation).

## Remaining Work

- None for Slice 7 (the planned roadmap is complete).

## Database Changes

`articles`: added `tags jsonb` (string[]), `category text`,
`enriched_at timestamptz` (migration `drizzle/0006_fluffy_jane_foster.sql`).

## API Changes

- Server Action: `enrichArticleAction(prev, articleId)`.

## Files Created / Modified

- Created: `lib/ai/json.ts` (+ test), `lib/enrich/{tags,classify,graph,enrich,actions}.ts`,
  `lib/enrich/{tags,classify}.test.ts`, `app/(app)/read/[id]/insights.tsx`,
  `scripts/verify-slice7.ts`
- Modified: `lib/db/schema.ts`, `lib/articles/queries.ts`,
  `app/(app)/read/[id]/page.tsx`, `app/components/article-card.tsx`
- Removed: `app/(app)/read/[id]/summary.tsx` (superseded by insights panel)

## Known Issues

- Slow local models can time out on the first (cold) node; the node degrades to a
  no-op and the step can be filled on re-run. Consider raising the AI timeout for
  very slow setups.
- Enrichment is per-article on demand (no batch UI / auto-on-ingest yet).

## Future Improvements

- Background/auto enrichment after ingestion (with a queue).
- Use tags/category to re-rank recommendations and to filter the library.
- LangGraph checkpointing/resume; parallel nodes; per-node model selection.

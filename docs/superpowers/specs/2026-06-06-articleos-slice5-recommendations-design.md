# ArticleOS — Slice 5 Design (Personalization / Recommendations)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions: "build slice 5 fully, don't ask")

## Goal

Recommend what to read next from the user's own library, personalized to their
reading behavior. Combines Slice 3 (AI) and Slice 4 (engagement signals).

## Decisions (autonomous, with rationale)

| Area | Decision | Why |
|------|----------|-----|
| What we recommend | The user's saved-but-unfinished articles (rank "read next") | Self-contained; external discovery is a later slice (RSS) |
| Mechanism | Embedding similarity to a taste profile + source affinity + recency | Real content personalization; showcases the AI abstraction |
| Vector store | `jsonb` array + cosine in TS | No pgvector dependency; fine for a personal library's size |
| Embedding timing | On-demand backfill action (not at ingestion) | Consistent with ADR-0014 (AI is on-demand); keeps the page render fast (no AI calls in render) |
| Fallback | Source affinity + recency when embeddings absent | Always works with zero AI; degrades gracefully |
| Page perf | Recommendations computed from STORED embeddings only | No AI latency in the library render |

## Architecture

```
lib/ai/embeddings.ts     Embedder interface + OpenAICompatibleEmbedder
                         (POST {baseUrl}/embeddings -> data[].embedding)
lib/ai/config.ts         + isEmbeddingConfigured() + getEmbedder() (AI_EMBED_MODEL)

lib/recommend/score.ts   Pure, tested:
  cosineSimilarity(a,b), weightedMean(vecs,weights),
  engagementWeight(article), normalizeAffinity(map),
  recencyScore(index,total), blendScore({sim,affinity,recency}),
  pickReason({sim,affinity,recency,hasSource})
lib/recommend/recommend.ts  getRecommendations(userId) ->
  { continueReading: Rec[], recommended: Rec[] }  (reads stored embeddings; no AI)
lib/recommend/actions.ts    refreshRecommendationsAction() — backfills embeddings
  for the user's articles missing them (capped per call), if configured

app/(app)/components/recommendations.tsx   "For you" section (server-rendered)
app/(app)/components/refresh-recs-button.tsx  client button -> refresh action
app/(app)/page.tsx          renders the section above the full library
```

## Scoring

- **Engaged set**: articles with `open_count > 0`; weight =
  `min(1, 0.6*(maxScrollPct/100) + 0.4*min(1, totalReadSeconds/300))`.
- **Taste profile**: weighted mean of engaged articles' embeddings (null if none
  have embeddings).
- **Source affinity**: per-source sum of weights, normalized to 0–1.
- **Candidates** = unread (`open_count === 0`). For each:
  - `sim` = `(cosine(candidate.embedding, taste)+1)/2` if both exist, else null.
  - `affinity` = normalized source affinity (0 if unknown source).
  - `recency` = newer `created_at` → higher (rank-normalized across candidates).
  - `score` = `sim != null ? 0.6*sim + 0.25*affinity + 0.15*recency
                            : 0.6*affinity + 0.4*recency`.
  - reason = the dominant contributor ("Similar to what you've read" /
    "From {source}, which you read" / "Recently added").
- **continueReading** = status `reading` (opened, scroll < 85%), newest-opened
  first. Always available (no embeddings needed).

## Database changes

`articles`: add `embedding jsonb` (number[]), `embedding_model text`,
`embedded_at timestamptz` (all nullable).

## Environment

```
AI_EMBED_MODEL=nomic-embed-text   # enables embedding-based recommendations
```
Uses the same `AI_PROVIDER` / `AI_BASE_URL` / `AI_API_KEY` as chat. Without it,
the heuristic fallback runs.

## Testing

- Unit (`lib/ai/embeddings.test.ts`): request shape + response parsing + errors
  (stubbed fetch).
- Unit (`lib/recommend/score.test.ts`): cosine, weighted mean, engagement weight,
  affinity normalization, recency, blend, reason selection.
- E2E (`scripts/verify-slice5.ts`): mock `/v1/embeddings` server; create a user
  with engaged + unread articles; backfill embeddings; assert the unread article
  most similar to engaged content ranks first; assert fallback works with no
  embeddings; assert per-user scoping (no cross-user leakage).
- Build/lint/typecheck; library renders the "For you" section (HTTP 200).

## Out of scope (Slice 5)

External discovery / RSS (Slice 6), pgvector/ANN indexing, auto-embedding at
ingestion, collaborative filtering, re-ranking by freshness of source feeds.

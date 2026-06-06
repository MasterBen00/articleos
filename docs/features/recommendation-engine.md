# Recommendation Engine

## Status

Completed (Slice 5)

## Purpose

Recommend what to read next from the user's own library, personalized to their
reading behavior — combining AI content embeddings (Slice 3) with engagement
signals (Slice 4).

## Requirements

- A "For you" area on the library: **Continue reading** (in-progress) and
  **Recommended** (ranked unread).
- Rank by content similarity to what the user actually engaged with, blended with
  source affinity and recency.
- Work with zero AI (graceful heuristic fallback); get better when embeddings are
  configured.
- Keep the library render fast (no AI calls during render).
- Per-user scoped.

## Technical Design

- **Embeddings (AI layer)**: `lib/ai/embeddings.ts` — `Embedder` interface +
  `OpenAICompatibleEmbedder` (POST `{baseUrl}/embeddings`). `lib/ai/config.ts`
  adds `isEmbeddingConfigured()` / `getEmbedder()` (env `AI_EMBED_MODEL`).
- **Storage**: `articles.embedding` (`jsonb` number[]), `embedding_model`,
  `embedded_at`. Cosine is computed in TS — no pgvector.
- **Pure scoring** (`lib/recommend/score.ts`): `cosineSimilarity`, `weightedMean`,
  `engagementWeight`, `normalizeAffinity`, `recencyScore`, `blendScore`,
  `pickReason`.
- **Ranking** (`lib/recommend/recommend.ts`): `getRecommendations(userId)` reads
  stored data only (no AI):
  - taste profile = engagement-weighted mean of engaged articles' embeddings;
  - source affinity = normalized engagement per source;
  - candidates (unread) scored `0.6*sim + 0.25*affinity + 0.15*recency`
    (or `0.6*affinity + 0.4*recency` without embeddings);
  - continue-reading = in-progress, most-recently-opened first.
- **Backfill** (`lib/recommend/actions.ts`): `refreshRecommendationsAction()`
  embeds the user's articles lacking an embedding (capped at 25/call), auth-scoped,
  graceful when embeddings unconfigured. (On-demand, like summaries — ADR-0014.)
- **UI**: `app/(app)/components/recommendations.tsx` ("For you" section, server-
  rendered) + `refresh-recs-button.tsx` (client). Rendered atop `(app)/page.tsx`.

## Completed Work

- Embedder + config; embedding columns + migration; pure scorers; ranking;
  backfill action; "For you" UI with reasons.
- Unit tests: `lib/ai/embeddings.test.ts`, `lib/recommend/score.test.ts`.
- E2E (`scripts/verify-slice5.ts`, mock `/v1/embeddings`): content-similarity
  ranking puts the on-topic unread first; heuristic fallback ranks the engaged
  source first without embeddings; continue-reading surfaces in-progress; per-user
  scoping holds.
- Authenticated HTTP smoke: "For you" renders Continue reading + Recommended with
  reasons and the refresh button.

## Remaining Work

- None for Slice 5.

## Database Changes

`articles`: added `embedding jsonb`, `embedding_model text`,
`embedded_at timestamptz` (migration `drizzle/0004_simple_the_santerians.sql`).

## API Changes

- Server Action: `refreshRecommendationsAction()`.
- Read path: `getRecommendations(userId)` (used by the library page).

## Files Created / Modified

- Created: `lib/ai/embeddings.ts` (+ test), `lib/recommend/{score,recommend,actions}.ts`,
  `lib/recommend/score.test.ts`, `app/(app)/components/{recommendations,refresh-recs-button}.tsx`,
  `scripts/verify-slice5.ts`
- Modified: `lib/ai/config.ts`, `lib/db/schema.ts`, `app/(app)/page.tsx`

## Known Issues

- Recommends only from the user's own saved articles (no external discovery —
  that's RSS, Slice 6).
- Cosine is computed in app code; fine for a personal library, not for very large
  corpora (would want pgvector/ANN then).
- The user's local Ollama has chat models but no embedding model, so the heuristic
  fallback runs until `AI_EMBED_MODEL` (e.g. `nomic-embed-text`) is pulled.

## Future Improvements

- Auto-embed at ingestion (background) once a queue exists.
- pgvector + ANN for scale; diversity/freshness re-ranking.
- Feed external candidates (RSS) into the same ranker.

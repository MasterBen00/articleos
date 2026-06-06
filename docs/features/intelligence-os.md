# Intelligence OS

## Status

Completed

## Goal

Make ArticleOS feel like an AI information operating system, not just a
read-it-later app: help users recall highlights, generate reusable briefings,
change summary depth, and discover cross-article relationships.

## Included

- `/review`: builds flashcards from highlights and schedules them with a simple
  spaced-repetition loop.
- Reader summary styles: brief, detailed, and ELI5 via the existing streaming
  summary route.
- `/briefing`: persists generated digest overviews as reusable briefing snapshots.
- `/connections`: surfaces high-similarity article pairs from existing
  embeddings, with filters, explanations, graph visualization, and
  cluster-to-collection creation.

## Design

- `flashcards` is one card per highlight per user. Cards store front/back text,
  due date, interval, ease, and last review time.
- `lib/review/cards.ts` owns deterministic card generation and review math;
  `lib/review/actions.ts` wraps owner-scoped Server Actions.
- `briefings` stores the generated digest overview, filter JSON, and article ids.
  Digest generation now saves successful overviews automatically.
- `lib/connections/graph.ts` reuses stored article embeddings and existing cosine
  scoring to produce a lightweight graph view without pgvector.
- `lib/connections/actions.ts` can save the visible connection cluster into a
  manual collection.
- Summary variants reuse `POST /api/summary/stream`; only the brief style updates
  the canonical `articles.summary` field.

## Verification

- `pnpm test`
- `pnpm lint`
- `pnpm exec tsc --noEmit`

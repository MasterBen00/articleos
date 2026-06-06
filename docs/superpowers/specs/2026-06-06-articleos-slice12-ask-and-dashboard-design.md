# ArticleOS — Slice 12 Design (Ask Your Reading + Dashboard)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions)

## Goal

1. **Ask Your Reading (RAG):** ask a question, retrieve relevant articles from
   the user's library, and answer with citations.
2. **Dashboard:** one page visualizing the user's reading (stats, activity over
   time, categories, sources, tags).

## Decisions

| Area | Decision | Why |
|------|----------|-----|
| Retrieval | Embedding cosine over the user's articles; keyword (ILIKE) fallback | Reuses Slice 5 embeddings; still works without an embed model |
| Answering | `provider.complete` with retrieved snippets as context, cite as [n] | Reuses the AI abstraction; no new SDK |
| Chat shape | Single-turn Q&A, history kept in client state (not persisted) | Delivers RAG value; no messages table (YAGNI) |
| Charts | Lightweight CSS bars (no chart library) | Zero deps, reliable SSR; enough for a personal dashboard |
| Schema | None | Chat not persisted; dashboard reads existing columns |

## Architecture

```
lib/chat/prompt.ts     buildChatPrompt(question, contexts) (pure)
lib/chat/retrieve.ts   retrieveContext(userId, query, k) — embedder cosine or
                       ILIKE fallback -> [{id,title,source,snippet}]
lib/chat/actions.ts    askLibraryAction(prev, formData) -> {answer, sources}
app/(app)/ask/page.tsx + ask-chat.tsx (client: question -> answer + cited sources)

lib/dashboard/queries.ts  getDashboardData(userId):
  stats (reuse getLibraryStats), activity (per-day, last 14d, gap-filled),
  categories, topSources, topTags (jsonb_array_elements_text)
lib/dashboard/activity.ts fillDailyCounts(rows, days, today) (pure)
app/(app)/dashboard/page.tsx + bar-list.tsx + activity-chart.tsx
app/(app)/layout.tsx      + "Ask" and "Dashboard" header links
```

## Behavior

- **Ask:** embed the question (or keyword-match if no embedder) → top-K articles
  (K=5) → if none, answer "nothing in your library on that"; else prompt the model
  with numbered snippets and return the answer + the cited source list (links to
  the reader). Client keeps a running Q&A list for the session.
- **Dashboard:** stat cards; a 14-day activity bar chart; horizontal bar lists for
  top categories, sources, and tags; all per-user.

## Testing

- Unit: `buildChatPrompt` (includes question + numbered sources);
  `fillDailyCounts` (gap-filling, ordering).
- E2E (`scripts/verify-slice12.ts`, mock embeddings): retrieval ranks the
  on-topic article first; keyword fallback works with no embedder; per-user
  scoping. (`scripts/verify-dashboard.ts`): category/source/tag/activity counts.
- Build/lint/typecheck; `/ask` and `/dashboard` render.

## Out of scope

Multi-turn memory/persistence, streaming answers, re-ranking, citation
highlighting in the reader, exportable reports.

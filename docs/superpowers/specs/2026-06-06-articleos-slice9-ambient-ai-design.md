# ArticleOS — Slice 9 Design (Ambient AI)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions)

## Goal

Make AI ambient: articles get enriched automatically (no manual click), and a
daily digest summarizes recent reading.

## Decisions

| Area | Decision | Why |
|------|----------|-----|
| "Queue" | `enriched_at IS NULL` **is** the pending queue | Zero new schema; the enrichment table already tells us what's pending |
| Trigger (immediate) | `after()` schedules enrichment of newly-ingested articles | Non-blocking; runs post-response (Slice 7 `enrichArticle` is callable with (id,userId)) |
| Trigger (catch-up) | The feeds cron also processes a pending-enrichment batch | One schedule covers feeds + backfill; resilient if an `after()` is dropped |
| Gating | Only auto-enrich when `isAIConfigured()` | No wasted work / errors when AI is off |
| Digest | On-demand AI overview over recent unread items on a `/digest` page | Bounded cost (button), no email infra; chains the summarizer |

## Architecture

```
lib/enrich/queue.ts      enrichPending(userId|null, limit) — enrich articles with
                         enriched_at IS NULL (per-user or global), best-effort
lib/ingest/actions.ts    addArticle: after(() => enrich the new id) if AI on
lib/feeds/refresh.ts     refreshFeed returns inserted ids
lib/feeds/actions.ts     schedule after() enrichment of new feed-item ids
app/api/cron/refresh-feeds/route.ts  also enrichPending(null, N) after feeds

lib/digest/digest.ts     getRecentForDigest(userId), buildDigestPrompt (pure),
                         generateDigestOverview(userId) (AI)
lib/digest/actions.ts    generateDigestAction (auth-scoped)
app/(app)/digest/page.tsx   recent unread items + "Generate overview" button
app/(app)/digest/*-client  client overview button
app/(app)/layout.tsx     + "Digest" header link
```

## Behavior

- **Auto-enrich**: after a save or feed insert, `after()` runs `enrichArticle`
  for the new id(s) (gated on AI configured, best-effort, errors swallowed).
- **Catch-up**: the hourly feeds cron calls `enrichPending(null, limit)` to
  enrich anything still `enriched_at IS NULL`.
- **Digest**: `/digest` lists recent (≤7 days) unread articles with their
  summaries/tags; "Generate overview" produces a short thematic paragraph via
  `provider.complete` over titles + summaries. Not persisted (on-demand).

## Testing

- Unit (`lib/digest/digest.test.ts`): `buildDigestPrompt` includes titles; empty
  handling.
- E2E (`scripts/verify-slice9.ts`, mock AI): a freshly inserted un-enriched
  article is enriched by `enrichPending`; only `enriched_at IS NULL` are picked;
  per-user scoping; `getRecentForDigest` returns recent unread.
- Build/lint/typecheck; `/digest` renders.

## Out of scope

A generic durable job system, email delivery, scheduled digest persistence,
parallel enrichment workers.

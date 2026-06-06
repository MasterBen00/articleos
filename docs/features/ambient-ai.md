# Ambient AI

## Status

Completed (Slice 9)

## Purpose

Make AI work without manual clicks: newly-saved articles get enriched
automatically in the background, and a digest summarizes recent reading.

## Requirements

- Auto-enrich articles after ingestion (manual save and RSS) — non-blocking.
- A resilient catch-up so nothing is left un-enriched.
- A digest page with an on-demand AI overview of recent unread items.
- Degrade gracefully when AI is unconfigured; per-user scoped.

## Technical Design

- **"Queue" = `enriched_at IS NULL`.** No new table. `lib/enrich/queue.ts` →
  `enrichPending(userId | null, limit)` enriches a capped batch of pending
  articles (per-user or global), best-effort; gated on `isAIConfigured()`.
- **Self-healing enrich:** `lib/enrich/enrich.ts` now stamps `enriched_at` **only
  when something was produced**, so a transient model outage leaves the article
  pending for retry.
- **Immediate trigger:** `after()` (from `next/server`) schedules enrichment off
  the response path — in `lib/ingest/actions.ts` (`addArticle`, the new id) and
  `lib/feeds/actions.ts` (after subscribe/refresh, `enrichPending(userId, n)`).
- **Catch-up:** `app/api/cron/refresh-feeds/route.ts` also calls
  `enrichPending(null, 10)` each run.
- **Digest:** `lib/digest/prompt.ts` (`buildDigestPrompt`, pure) +
  `lib/digest/digest.ts` (`getRecentForDigest`: ≤7-day unread, non-archived) +
  `lib/digest/actions.ts` (`generateDigestAction`) + `app/(app)/digest/{page,
  digest-overview}.tsx`; "Digest" header link.

## Completed Work

- Auto-enrichment on save and on feed ingest; cron catch-up; digest page +
  on-demand AI overview.
- Unit tests: `lib/digest/digest.test.ts` (prompt builder).
- E2E (`scripts/verify-slice9.ts`): `enrichPending` processes only `enriched_at
  IS NULL`, persists outputs, is idempotent, per-user scoped; digest query works.

## Remaining Work

None for Slice 9.

## Database Changes

None (reuses Slice 7's `enriched_at` as the pending marker).

## API Changes

- `enrichPending(userId|null, limit)`; `generateDigestAction`.
- `enrichArticle` only stamps `enriched_at` when output was produced.
- Cron route response now includes `enriched` count.

## Files Created / Modified

- Created: `lib/enrich/queue.ts`, `lib/digest/{prompt,digest,actions}.ts`,
  `app/(app)/digest/{page,digest-overview}.tsx`, `lib/digest/digest.test.ts`,
  `scripts/verify-slice9.ts`
- Modified: `lib/enrich/enrich.ts`, `lib/ingest/actions.ts`,
  `lib/feeds/actions.ts`, `app/api/cron/refresh-feeds/route.ts`,
  `app/(app)/layout.tsx`

## Known Issues

- `after()` runs within the response's function lifetime; a very slow model may
  not finish before the instance winds down — the cron catch-up covers that.
- Digest is on-demand (not emailed/persisted); no scheduled delivery.

## Future Improvements

- A durable job queue + worker; scheduled/emailed digests; parallel enrichment.

# Production Hardening

## Status

Completed

## Goal

Make the feature-complete app resilient under heavier usage by addressing the
main production-readiness gaps:

- Library pagination
- Rate limiting on sensitive or expensive actions
- Route-level loading, error, and not-found UI
- Component and integration tests for key client flows
- A durable background job queue for enrichment

## Scope

Slice 13 focuses on hardening existing behavior rather than adding brand-new
product surfaces.

### Included

- Paginated library queries and UI
- Shared server-side rate limiting helpers applied to auth, AI, ingestion, and
  feed mutations
- Styled `loading.tsx`, `error.tsx`, and `not-found.tsx` boundaries
- React component tests for important interactive forms
- A database-backed jobs table and worker flow for enrichment jobs with retries

### Excluded

- OAuth and email-based auth flows
- Streaming AI responses
- Multi-turn chat
- Inline reader highlights
- Library keyboard navigation

## Design

### Pagination

Use page-based pagination first. It is simple, stable with URL-driven filters,
works naturally with SSR, and avoids premature client complexity.

### Rate limiting

Use a database-backed fixed-window limiter. It works in local development and on
Vercel without introducing an external dependency. Expensive or abuse-prone
actions will identify actors by user id when available, otherwise by request IP.

### Durable jobs

Replace the current implicit queue (`enriched_at IS NULL`) with explicit jobs.
The queue remains database-backed to preserve the current local-first setup.

Jobs support:

- pending / running / retry / completed / failed states
- attempt counts
- `next_run_at` for retry backoff
- lock timestamps for recovery from interrupted runs
- payload metadata for article enrichment work

The ingest and feed flows enqueue enrichment jobs. We still attempt immediate
best-effort processing after the response for responsiveness, but correctness no
longer depends on that callback completing.

## Main files

- `lib/articles/queries.ts`
- `app/(app)/page.tsx`
- `lib/rate-limit/*`
- `lib/jobs/*`
- `lib/ingest/*`
- `lib/feeds/*`
- `app/api/cron/refresh-feeds/route.ts`
- `app/**/loading.tsx`, `app/**/error.tsx`, `app/not-found.tsx`
- component tests under `app/**` and `lib/**`

## Verification

- Component tests for auth, ask, and library controls
- Full test suite green
- `pnpm lint`, `pnpm exec tsc --noEmit`, and `pnpm build` green

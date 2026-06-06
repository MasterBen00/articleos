# Slice 13 Design - Production Hardening

Date: 2026-06-06
Status: Approved for implementation

## Why this slice

ArticleOS has broad product coverage through Slices 1-14, with Slice 13 focused
on production hardening while later slices deepen the user experience. Its remaining
gaps are operational:

- the library query path does not page
- expensive actions are unthrottled
- route transitions and failures are not styled
- client components lack focused tests
- ambient enrichment lacks durable retries and visibility

This slice hardens those edges without changing the product model.

## Decisions

### 1. Page-based library pagination

Use URL-driven page numbers with a fixed page size. This fits the existing
server-rendered library and avoids adding client-side data fetching complexity.

### 2. DB-backed fixed-window rate limiting

Implement rate limiting in Postgres so it works the same way locally and in
production. Prefer user-scoped limits for signed-in flows and IP-scoped limits
for anonymous auth attempts.

### 3. Explicit jobs table

Introduce a `jobs` table for enrichment work instead of relying on article rows
as an implicit queue.

Columns should support:

- job kind
- payload
- status
- attempts / max attempts
- next run time
- lock time
- last error
- created / updated / completed timestamps

### 4. Best-effort immediate drain plus durable retry

For responsive UX, enqueue jobs and then attempt a very small immediate drain
after the response. For correctness, cron and future worker invocations continue
draining due jobs until completion or terminal failure.

### 5. Route-level boundaries

Add loading and error UI at route-group level plus a global 404. Keep them small
and consistent with the existing visual language.

### 6. Component tests

Add React component coverage for key forms and controls using Vitest with a
browser-like environment.

## Non-goals

- streaming AI
- multi-turn chat
- OAuth / email workflows
- richer dashboard charts
- inline highlight rendering

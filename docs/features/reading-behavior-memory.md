# Reading-Behavior Memory

## Status

Completed (Slice 4)

## Purpose

Capture how a user actually engages with an article — active reading time and how
far they scrolled — and turn it into a meaningful reading status. This is the
signal foundation for personalization (Slice 5).

## Requirements

- Track active time-on-page (only while the tab is visible and focused).
- Track the furthest scroll depth reached.
- Accumulate these per-user, per-article, robustly (deltas, not absolutes).
- Clamp untrusted client input server-side.
- Derive and display a status: Unread / Reading / Read.

## Technical Design

- **`lib/reading/progress.ts`** (pure, unit-tested):
  - `computeScrollPct(scrollY, viewportH, docH)` → 0–100 (100 if doc fits screen).
  - `clampSeconds(n)` → 0–120 (anti-abuse ceiling per flush).
  - `clampScrollPct(n)` → 0–100.
  - `deriveReadingStatus({openCount, maxScrollPct})` → `unread | reading | read`
    (Read at `maxScrollPct >= 85`).
  - `formatReadTime(seconds)` → `"—" | "45s" | "3m"`.
- **`lib/articles/actions.ts` → `recordReadingProgress(id, secondsDelta, scrollPct)`**:
  auth-scoped; clamps inputs; `total_read_seconds += seconds`,
  `max_scroll_pct = greatest(max_scroll_pct, scroll)`, bumps `last_opened_at`.
  No revalidation (called frequently).
- **`app/(app)/read/[id]/reading-tracker.tsx`** (client, replaces the old
  `record-open.tsx`): `markOpened` on mount, a 1s heartbeat that counts seconds
  only while `visibilityState==="visible" && document.hasFocus()`, a scroll
  listener tracking the max %, and flushes deltas every 15s, on
  `visibilitychange → hidden`, and on unmount.
- **`app/components/article-card.tsx`**: shows the derived status and, once
  engaged, `<scroll>% scrolled` and time read.
- **`lib/articles/queries.ts`**: `ArticleSummary` gains `openCount`,
  `totalReadSeconds`, `maxScrollPct`.

## Completed Work

- Engagement columns + migration; pure helpers; auth-scoped clamped action;
  client tracker; richer library card; status derivation.
- Unit tests (`lib/reading/progress.test.ts`, 14 cases).
- E2E (`scripts/verify-slice4.ts`): seconds accumulate, scroll keeps the max,
  over-large deltas clamp to 120, per-user scoping (a non-owner records nothing),
  status derivation.
- Authenticated HTTP smoke: library shows status + `% scrolled` + time read;
  reader renders with the tracker.

## Remaining Work

- None for Slice 4.

## Database Changes

`articles`: added `total_read_seconds integer not null default 0` and
`max_scroll_pct integer not null default 0`
(migration `drizzle/0003_amused_major_mapleleaf.sql`). `is_read` now means
"has been opened"; completion is derived from `max_scroll_pct`.

## API Changes

- Server Action: `recordReadingProgress(id, secondsDelta, scrollPct)`.

## Files Created / Modified

- Created: `lib/reading/progress.ts` (+ test),
  `app/(app)/read/[id]/reading-tracker.tsx`, `scripts/verify-slice4.ts`
- Modified: `lib/db/schema.ts`, `lib/articles/{actions,queries}.ts`,
  `app/(app)/read/[id]/page.tsx`, `app/components/article-card.tsx`
- Removed: `app/(app)/read/[id]/record-open.tsx`

## Known Issues

- A hard tab/browser kill can drop the final partial flush (best-effort;
  `visibilitychange` covers tab switches and mobile backgrounding).
- "Active" time uses visibility + focus only (no idle/mouse-movement detection).

## Future Improvements

- `navigator.sendBeacon`-style final flush for hard exits.
- Idle detection; per-section read tracking.
- Use these signals (with summary/embeddings) to rank recommendations (Slice 5).

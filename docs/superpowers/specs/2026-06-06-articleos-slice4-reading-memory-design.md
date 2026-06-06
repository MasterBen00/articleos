# ArticleOS — Slice 4 Design (Reading-Behavior Memory)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions: "build slice 4 fully, don't ask")

## Goal

Capture richer per-article engagement — active reading time and scroll depth — and
surface a meaningful reading status. This is the signal foundation for Slice 5
personalization.

## Decisions (autonomous, with rationale)

| Area | Decision | Why |
|------|----------|-----|
| Signals | active time-on-page + max scroll depth (plus existing open count/timestamps) | The two signals that best indicate real engagement |
| Storage | aggregate columns on the per-user `articles` row | Consistent with existing model; personalization needs aggregates, not raw events |
| Event log table | **No** | YAGNI — adds complexity with no current consumer |
| Capture | client heartbeat (visibility/focus-aware) + scroll listener, flushed as deltas | Accurate "active" time; cheap |
| Trust | server **clamps** deltas (seconds 0–120/flush, scroll 0–100) | Client input is untrusted |
| Status | derive Unread / Reading / Read (Read = scrolled ≥ 85%) | Turns raw numbers into a useful, visible signal |

## Database changes

`articles`: add
- `total_read_seconds integer not null default 0`
- `max_scroll_pct integer not null default 0`

(Existing reading-memory columns stay: `is_read` = "has been opened",
`open_count`, `first_opened_at`, `last_opened_at`.)

## Architecture

```
lib/reading/progress.ts        Pure helpers (testable, no I/O):
  computeScrollPct(scrollY, viewportH, docH) -> 0..100
  clampSeconds(n) -> 0..120
  clampScrollPct(n) -> 0..100
  deriveReadingStatus({openCount, maxScrollPct}) -> "unread"|"reading"|"read"
  formatReadTime(totalSeconds) -> e.g. "3m"

lib/articles/actions.ts        + recordReadingProgress(id, secondsDelta, scrollPct)
                               (auth-scoped; clamps; accumulates seconds; takes
                                GREATEST for scroll; bumps last_opened_at)

app/(app)/read/[id]/reading-tracker.tsx   Client: markOpened on mount, then a
  1s heartbeat (only while visible+focused) accumulating active seconds, a scroll
  listener tracking max %, flushing deltas every ~15s and on tab-hide/unmount.

app/(app)/read/[id]/page.tsx   Uses <ReadingTracker> (replaces <RecordOpen>).
app/(app)/components/article-card.tsx   Shows status (Unread/Reading/Read) +
  scroll % and time read.
lib/articles/queries.ts        ArticleSummary gains totalReadSeconds, maxScrollPct.
```

`recordReadingProgress` SQL:
```
update articles set
  total_read_seconds = total_read_seconds + <clampedSeconds>,
  max_scroll_pct     = greatest(max_scroll_pct, <clampedScrollPct>),
  last_opened_at     = now()
where id = $id and user_id = $userId
```

## Capture details (client)

- Heartbeat: `setInterval(1000)` increments a counter only when
  `document.visibilityState === "visible"` and `document.hasFocus()`.
- Scroll: on scroll, `maxScrollPct = max(maxScrollPct, computeScrollPct(...))`.
- Flush: every 15s if there's a pending second-delta or new scroll max; also on
  `visibilitychange → hidden` and on unmount. Each flush sends
  (accumulatedSeconds since last flush, current maxScrollPct) then resets the
  seconds counter. Server takes GREATEST for scroll, so resending max is fine.
- Limitation: a hard browser/tab kill may drop the final partial flush
  (best-effort; `visibilitychange` covers tab switches and mobile backgrounding).

## Testing

- Unit (`lib/reading/progress.test.ts`): scroll math (incl. doc ≤ viewport ⇒
  100), clamping bounds, status derivation thresholds, time formatting.
- E2E (`scripts/verify-slice4.ts`): exercise the exact accumulation SQL — two
  progress updates accumulate seconds and keep the max scroll; an over-large delta
  is clamped; a non-owner update affects 0 rows; status derives correctly.
- Build/lint/typecheck; reader and library render (HTTP 200).

## Out of scope (Slice 4)

Personalization/recommendations (Slice 5), raw event logging/analytics, idle
detection beyond visibility+focus, cross-device merge, charts/streaks.

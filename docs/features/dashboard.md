# Dashboard

## Status

Completed (Slice 12)

## Purpose

A single page that visualizes the user's reading: headline stats, activity over
time, and top categories / sources / tags.

## Requirements

- Stat cards (saved, unread, reading, read, favorites, time read).
- Articles-saved activity for the last 14 days.
- Top categories, sources, and tags.
- Per-user; no extra dependencies; empty state when there's no data.

## Technical Design

- **`lib/dashboard/activity.ts`** — `fillDailyCounts(rows, days, today)` (pure):
  expands sparse per-day counts into a continuous gap-filled series.
- **`lib/dashboard/queries.ts`** — `getDashboardData(userId)`: `getLibraryStats`
  + four aggregates via `db.execute(sql\`…\`)` (activity per day; categories;
  sources via `coalesce(site_name,'Unknown')`; tags via
  `jsonb_array_elements_text(tags)`), all user-scoped, run with `Promise.all`.
- **UI** — `app/(app)/dashboard/{page,bar-list,activity-chart}.tsx`: CSS-only
  horizontal bar lists and a column chart (no chart library). "Dashboard" header
  link.

## Completed Work

- Stats, 14-day activity chart, top categories/sources/tags; empty state.
- Unit: `lib/dashboard/activity.test.ts`.
- E2E (`scripts/verify-slice12.ts`): category/source/tag/activity counts +
  per-user scoping.

## Remaining Work

None.

## Database Changes

None (reads existing columns).

## API Changes

- Read path: `getDashboardData(userId)`.

## Files Created / Modified

- Created: `lib/dashboard/{activity,queries}.ts`, `lib/dashboard/activity.test.ts`,
  `app/(app)/dashboard/{page,bar-list,activity-chart}.tsx`
- Modified: `app/(app)/layout.tsx` (Dashboard link)

## Known Issues

- Charts are simple CSS bars (no axes/tooltips beyond title attributes).
- Activity window is a fixed 14 days.

## Future Improvements

- A charting library for richer visuals; selectable ranges; reading streaks;
  per-category time-spent.

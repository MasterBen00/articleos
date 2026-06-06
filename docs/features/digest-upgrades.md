# Digest Upgrades

## Status

Completed

## Goal

Let users shape their digest instead of always getting "recent unread, 7 days".

## Scope

### Included

- Day window (e.g. 1 / 7 / 30 days)
- Read scope: unread (default) / favorites / all
- Narrow by category, tag, or source
- AI overview summarizes exactly the filtered list

### Excluded

- Scheduled or emailed digests (still on-demand)
- Saved digest presets

## Design

`lib/digest/filters.ts` (pure, unit-tested) parses URL search params into
`DigestFilters { days, scope, category, tag, source }`. `getRecentForDigest`
applies them: scope maps to the read/favorite predicate, plus category/tag/source
and the day window. The `/digest` page renders filter controls and passes the
parsed filters to the list and to `generateDigestAction` (the action is bound to
the active filters so the overview matches the visible articles).

## Verification

- Unit tests for `parseDigestFilters`
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

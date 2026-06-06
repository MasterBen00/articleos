# Browse Pages

## Status

Completed

## Goal

Make the library explorable by its own structure — let users see and jump to the
tags, categories, and sources present in their saved reading instead of guessing
filter URLs.

## Scope

### Included

- `/browse` hub linking to the three facets
- `/browse/tags`, `/browse/categories`, `/browse/sources`
- Each lists entities with article counts, ordered by count
- Each entry links into the existing filtered library view

### Excluded

- New filtering semantics (browse only links into existing `queryArticlesPage`)
- Per-facet pages with their own pagination (the library view handles that)

## Design

`lib/articles/facets.ts` adds aggregate queries over the user's non-archived
library:

- `listTagsWithCounts` — unnests the `tags` jsonb array and counts per tag
- `listCategoriesWithCounts` — groups by `category`
- `listSourcesWithCounts` — groups by `site_name` (host fallback handled in UI)

Browse pages are thin `force-dynamic` server components. Tag entries link to
`/?tag=…`, categories to `/?category=…`, and sources to `/?q=…` (source search),
reusing the Slice 8 library filters. A "Browse" link is added to the app nav.

## Verification

- Unit tests for the count/sort shaping helper
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

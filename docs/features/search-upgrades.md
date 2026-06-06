# Search Upgrades

## Status

Completed

## Goal

Make library search rank by relevance, show why each result matched, and let
users save searches they run often.

## Scope

### Included

- Relevance ordering for the default sort when a query is present (`ts_rank`)
- Result snippets via `ts_headline`
- Saved searches: name + restore the exact filter URL

### Excluded

- Semantic/vector search of the library list (Ask covers retrieval)
- Fuzzy typo correction

## Design

`queryArticlesPage` keeps `ilike` matching but, when `q` is set and sort is the
default, orders by `ts_rank` over a `to_tsvector` of title/excerpt/text and
selects a `ts_headline` snippet into the (optional) `ArticleSummary.snippet`,
rendered on the card.

Saved searches use a `saved_searches` table (name + query string). The pure
`filtersToSearchParams` (unit-tested) serializes the active `LibraryFilters`;
`saveSearchAction`/`deleteSearchAction` manage rows; a saved-searches strip on
the library lists them as links and offers "Save this search" when filtering.

## Verification

- Unit tests for `filtersToSearchParams`
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

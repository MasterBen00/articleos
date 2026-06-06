# Library Power Tools

## Status

Completed (Slice 8)

## Purpose

Turn the library into a real product surface: manage articles (delete, archive,
star, mark read/unread), search/filter/sort, see semantically "Related articles",
an at-a-glance overview, and a dark-mode toggle.

## Requirements

- Delete / archive / favorite an article; manual mark read & unread.
- Search + filter (status, category, tag, view) + sort; shareable URLs.
- "Related articles" in the reader (by embedding similarity).
- An overview band of counts; a light/dark theme toggle.

## Technical Design

- **Schema:** `articles.is_archived`, `articles.is_favorite` (booleans).
- **Filters (pure):** `lib/articles/filters.ts` — `parseLibraryFilters(searchParams)`
  + `hasActiveFilters`. Typed/clamped; drives SSR.
- **Queries:** `lib/articles/queries.ts` — `queryArticles(userId, filters)`
  (dynamic `and(...)`: view excludes/limits archived; ILIKE search over
  title/excerpt/summary/text; status via column predicates; category eq; tag via
  `tags @> [..]::jsonb`; sort newest/oldest/recent/most-read), `listCategories`,
  `getLibraryStats` (filtered counts via `count(*) filter (where …)`).
- **Actions:** `lib/articles/actions.ts` — `deleteArticle`, `setArchived`,
  `setFavorite`, `markRead` (force read: scroll=85, openCount≥1), `markUnread`
  (reset signals). All auth-scoped via `updateOwned` helper.
- **Related:** `lib/recommend/related.ts` — `getRelated` = top cosine neighbors
  over stored embeddings (reuses `cosineSimilarity`); `[]` when no embedding.
- **UI:** `library-controls.tsx` (client, updates URL), `overview-band.tsx`,
  `article-controls.tsx` (client; star/archive/delete [+read/unread in reader],
  delete confirm), `theme-toggle.tsx` (client) + no-flash inline script in
  `app/layout.tsx`; reader `related.tsx`; updated `app/(app)/page.tsx`,
  `app/components/article-card.tsx`, `app/(app)/read/[id]/page.tsx`,
  `app/(app)/layout.tsx`.

## Completed Work

- Article CRUD/management; URL-driven search/filter/sort + views (All/Favorites/
  Archive); overview band; semantic Related; dark-mode toggle.
- Unit tests: `lib/articles/filters.test.ts`.
- E2E (`scripts/verify-slice8.ts`): filters/sort/views, stats, related ranking,
  management column effects, per-user scoping.

## Remaining Work

None for Slice 8.

## Database Changes

`articles`: `is_archived boolean not null default false`,
`is_favorite boolean not null default false`
(migration `drizzle/0007_bouncy_rawhide_kid.sql`).

## API Changes

- Server Actions: `deleteArticle`, `setArchived`, `setFavorite`, `markRead`,
  `markUnread`.
- Read paths: `queryArticles`, `listCategories`, `getLibraryStats`, `getRelated`.

## Files Created / Modified

- Created: `lib/articles/filters.ts` (+ test), `lib/recommend/related.ts`,
  `app/(app)/components/{library-controls,overview-band,article-controls,theme-toggle}.tsx`,
  `app/(app)/read/[id]/related.tsx`, `scripts/verify-slice8.ts`
- Modified: `lib/db/schema.ts`, `lib/articles/{queries,actions}.ts`,
  `app/(app)/page.tsx`, `app/components/article-card.tsx`,
  `app/(app)/read/[id]/page.tsx`, `app/(app)/layout.tsx`, `app/layout.tsx`

## Known Issues

- No pagination yet (fine for personal-scale libraries; see backlog Tier 4).
- Dark-mode toggle is homegrown (class + localStorage + inline script), not a lib.

## Future Improvements

- Pagination / infinite scroll; saved filter presets; tag cloud page.

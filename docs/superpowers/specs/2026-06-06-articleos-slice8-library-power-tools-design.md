# ArticleOS — Slice 8 Design (Library Power Tools)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions)

## Goal

Make the library a real product surface: manage articles (delete/archive/star,
mark read/unread), search & filter & sort, see "Related articles" (semantic), an
at-a-glance overview, and a dark-mode toggle.

## Decisions

| Area | Decision | Why |
|------|----------|-----|
| Article ops | `is_archived` + `is_favorite` columns; delete/archive/star/markRead/markUnread actions | Fills the CRUD gap; minimal schema |
| Filtering | Server-side `queryArticles(userId, filters)` driven by URL searchParams | SSR-friendly, shareable URLs, scales |
| Filter UI | A small client `LibraryControls` updating the URL; native styled `<select>`/inputs | Avoids more shadcn/base-ui components (init was fragile); reliable |
| Status | Derived from columns (unread/reading/read); manual mark sets those columns | Reuses Slice 4 logic; no extra status column |
| Related | `getRelated` = top cosine neighbors over stored embeddings (same user, excl. self) | Reuses Slice 5 embeddings; graceful when none |
| Dark mode | `.dark`/`.light` class on `<html>` + inline no-flash script + toggle, localStorage | Zero dep; composes with existing CSS (`@custom-variant dark`, prefers-color-scheme) |
| Overview | `getLibraryStats(userId)` strip on the library | Uses data already collected |

## Database changes

`articles`: add `is_archived boolean not null default false`,
`is_favorite boolean not null default false`.

## Architecture

```
lib/articles/actions.ts   + deleteArticle, setArchived, setFavorite,
                            markRead, markUnread (auth-scoped)
lib/articles/queries.ts   + queryArticles(userId, LibraryFilters),
                            listCategories(userId), getLibraryStats(userId)
lib/articles/filters.ts   parseLibraryFilters(searchParams) -> LibraryFilters (pure)
lib/recommend/related.ts  getRelated(articleId, userId, limit)

app/(app)/page.tsx                   reads searchParams -> queryArticles
app/(app)/components/library-controls.tsx   client: search/status/category/sort/view
app/(app)/components/overview-band.tsx       stats strip
app/components/article-card.tsx              + star/archive/delete controls
app/(app)/read/[id]/related.tsx              "Related articles" list
app/(app)/read/[id]/article-actions.tsx      reader controls (star/archive/delete/read)
app/(app)/components/theme-toggle.tsx        client dark-mode toggle
app/layout.tsx                               inline theme script (no flash)
```

## Filters / sort

`LibraryFilters = { q?, status?: unread|reading|read, category?, tag?, source?,
view: all|favorites|archive, sort: newest|oldest|recent|most-read }`.
Default view `all` excludes archived. Search = ILIKE over title/excerpt/summary
(+ tag contains). Status via column predicates. Tag via jsonb containment.

## Testing

- Unit (`lib/articles/filters.test.ts`): parse/clamp searchParams.
- E2E (`scripts/verify-slice8.ts`): archive/favorite/delete/markRead change state
  and are user-scoped; queryArticles honors search/status/category/tag/view/sort;
  getRelated ranks the most-similar article first; getLibraryStats counts.
- Build/lint/typecheck; library renders controls + overview; reader renders Related.

## Out of scope

Highlights/notes (Slice 10), pagination (Tier 4), charts dashboard.

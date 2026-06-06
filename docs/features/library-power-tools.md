# Library Power Tools

## Status

Completed (Slices 8, 13, and 14)

## Purpose

Turn the library into a real product surface: manage articles, search/filter/sort,
paginate larger collections, navigate by keyboard, see related articles, and get
an at-a-glance overview.

## Requirements

- Delete / archive / favorite an article; manual mark read & unread.
- Search + filter (status, category, tag, view) + sort; shareable URLs.
- Paginate the library for larger collections.
- Support `j` / `k` navigation and focused-card `Enter`.
- Show related articles in the reader.
- Show an overview band of counts and keep the dark-mode toggle.

## Technical Design

- **Filters:** `lib/articles/filters.ts` parses and clamps URL state.
- **Queries:** `lib/articles/queries.ts` supports both `queryArticles(...)` and
  `queryArticlesPage(...)`.
- **UI:** `library-controls.tsx` updates URL state and clears `page` when filters
  change, `library-shortcuts.tsx` handles `j` / `k`, and `app/(app)/page.tsx`
  renders pagination controls.
- **Cards:** `app/components/article-card.tsx` exposes focusable library links
  for keyboard navigation.

## Completed Work

- Article CRUD/management.
- URL-driven search/filter/sort + All/Favorites/Archive views.
- Paginated library.
- Keyboard navigation.
- Overview band.
- Related articles.
- Dark-mode toggle.

## Remaining Work

No required work for the shipped scope.

## Known Issues

- Dark-mode toggle is homegrown (class + localStorage + inline script), not a lib.

## Future Improvements

- Saved filter presets
- Tag cloud / browse pages

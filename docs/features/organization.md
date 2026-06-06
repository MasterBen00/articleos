# Organization

## Status

Completed

## Goal

Give the library manual structure and a safety net: group articles into
collections, act on many at once, and recover deleted items.

## Sub-features

### Collections / reading lists (#22)

`collections` + `collection_articles` tables (per user). `lib/articles/collections.ts`
provides CRUD and membership queries; Server Actions in
`lib/articles/collection-actions.ts` create/rename/delete and add/remove. The
`/collections` page lists collections with counts and a create form;
`/collections/[id]` shows that collection's articles. The reader has an
"Add to collection" control. `cleanCollectionName` (pure) is unit-tested.

### Bulk multi-select (#23)

`LibrarySelection` (client) wraps the library list with per-card checkboxes and
a toolbar: archive, mark read/unread, move to trash, add to collection. Bulk
Server Actions (`bulkArchive`, `bulkTrash`, `bulkSetRead`, `bulkAddToCollection`)
apply owner-scoped updates. Keyboard nav still works.

### Trash + soft delete (#24)

`articles.deleted_at` makes delete reversible. Deleting sets `deleted_at`; the
`trash` library view lists deleted articles with **Restore** and **Delete
forever**. Every read path filters `deleted_at IS NULL`, so trashed articles
vanish from the library, search, facets, stats, recommendations, related, Ask,
digest, dashboard, the highlights workspace, and the enrichment queue. The
reader 404s for a trashed article.

## Design

See ADR-0042 and the Slice 21 design spec. Collections reuse `ArticleCard`;
bulk actions reuse the owner-scoped update pattern; soft delete adds one column
plus a shared `deleted_at IS NULL` predicate across queries.

## Verification

- Unit tests: `cleanCollectionName`, trash-view filter parsing
- `scripts/verify-slice21.ts` (collections membership, soft-delete hides from
  library/stats/related but appears in trash, restore)
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

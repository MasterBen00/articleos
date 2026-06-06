# Slice 21 Design - Organization

Date: 2026-06-06
Status: Approved for implementation

## Why this slice

Backlog items #22-24. Beyond tags/search there's no way to *group* articles,
act on many at once, or recover from a delete. This slice adds manual structure
and safety.

## Scope & decisions

### #22 Collections / reading lists

Add `collections` (per user) and a `collection_articles` join table (unique on
`(collection_id, article_id)`). CRUD + add/remove are user-scoped Server
Actions. `/collections` lists collections with counts (+ create); `/collections/[id]`
shows a collection's articles using the existing `ArticleCard`. The reader gets
an "Add to collection" control. A pure `cleanCollectionName` is unit-tested. See
ADR-0042.

### #23 Bulk multi-select actions

A client `LibrarySelection` wrapper renders the current page of cards with
checkboxes and a selection toolbar: **archive**, **mark read/unread**, **move to
trash**, and **add to collection**. It calls bulk Server Actions
(`bulkArchive`, `bulkTrash`, `bulkSetRead`, `bulkAddToCollection`) that loop the
owner-scoped updates. Existing keyboard nav (`j`/`k`/`Enter`) is preserved.

### #24 Trash + undo (soft delete)

Add `articles.deleted_at`. Delete now **soft-deletes** (sets `deleted_at`)
instead of removing the row; a `trash` library view lists deleted articles with
**Restore** and **Delete forever**. Soft-deleted articles are hidden everywhere
else — every read path that selects from `articles` (library queries, facets,
stats, recommendations, related, ask retrieval, digest, dashboard, highlights
workspace, enrichment queue) gains a `deleted_at IS NULL` filter. The reader
404s for a trashed article. After deleting, the user can restore from Trash
(the "undo").

## Non-goals

- Nested collections / smart (rule-based) collections
- Auto-purging trash on a schedule (manual "Delete forever" only)
- Drag-and-drop ordering within a collection

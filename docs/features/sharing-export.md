# Sharing & Export

## Status

Completed

## Goal

Let users get their reading out of ArticleOS as portable files.

## Scope

### Included

- Export the library as Markdown and CSV (title, source, url, category, tags,
  status, summary, dates)
- Download links on `/settings` (alongside highlight export)

### Excluded

- Direct Notion/Obsidian integrations (Markdown is the bridge)
- Scheduled/automatic exports

## Design

`lib/articles/export.ts` (pure, unit-tested) renders article rows to Markdown and
CSV with proper CSV escaping. `GET /api/library/export?format=md|csv` streams the
file with `Content-Disposition` download headers, mirroring the Slice 16
highlights exporter. A "Data export" card on `/settings` links to library and
highlight exports.

## Verification

- Unit tests for the library export formatters
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

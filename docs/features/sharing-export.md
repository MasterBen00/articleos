# Sharing & Export

## Status

Completed

## Goal

Let users share selected reading publicly and get their reading out of ArticleOS
as portable files.

## Scope

### Included

- Export the library as Markdown and CSV (title, source, url, category, tags,
  status, summary, dates)
- Export library files shaped for Obsidian Markdown, Notion CSV, and Readwise CSV
- Create and revoke public read-only article links from the reader
- Download links on `/settings` (alongside highlight export)

### Excluded

- Direct Notion/Obsidian/Readwise API integrations (files are the bridge)
- Scheduled/automatic exports

## Design

`lib/articles/export.ts` (pure, unit-tested) renders article rows to Markdown,
CSV, Obsidian Markdown, Notion CSV, and Readwise CSV with proper CSV escaping.
`GET /api/library/export?format=md|csv|obsidian|notion|readwise` streams the
file with `Content-Disposition` download headers, mirroring the Slice 16
highlights exporter. Public shares use `share_links` tokens and
`app/share/[token]/page.tsx`; owner actions live in `lib/sharing/actions.ts`.
A "Data export" card on `/settings` links to library and highlight exports.

## Verification

- Unit tests for the library export formatters
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

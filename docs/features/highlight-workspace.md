# Highlight Workspace

## Status

Completed

## Goal

Make highlights a first-class, cross-library workspace: color them, see them all
in one place, and export them.

## Scope

### Included

- Highlight colors (enumerated palette), chosen when creating a highlight
- Inline marks and the reader panel render the chosen color
- A library-wide `/highlights` view grouped by article
- Export of all highlights/notes as Markdown and CSV

### Excluded

- Highlight tags or folders
- Rich-text notes
- "Ask about my highlights" flows (future)

## Design

### Colors

`highlights.color` (text, default "yellow") stores an enumerated palette value
validated in `lib/highlights/colors.ts` (pure). The highlighter popup offers the
palette; `decorateArticleHtml` applies a `data-color` attribute and the panel
shows a swatch.

### Library-wide view

`lib/highlights/queries.ts` adds `listAllHighlights(userId)` joining articles so
each highlight carries its article id/title. `/highlights` groups them by
article with links into the reader and per-article counts.

### Export

`lib/highlights/export.ts` (pure, unit-tested) renders highlight rows to
Markdown and CSV. `GET /api/highlights/export?format=md|csv` streams the file
with `Content-Disposition` download headers.

## Verification

- Unit tests for the color validator and export formatters
- `pnpm lint`, `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm build`

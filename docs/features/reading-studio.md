# Reading Studio

## Status

Completed (Slices 10 and 14)

## Purpose

Make the reader a real reading tool: capture **highlights & notes**, **resume**
where you left off, re-render saved highlights inline, and drive the reader with
**keyboard shortcuts**.

## Requirements

- Select text to save a highlight; add/edit a note; delete; stay per-user/per-article.
- Resume scroll to the furthest point previously reached.
- Reader shortcuts (back/star/archive); `/` focuses library search.
- Re-render saved highlights inline inside sanitized article content.

## Technical Design

- **Schema:** `highlights` table (`user_id`, `article_id`, `quote`, `note`, `created_at`).
- **`lib/highlights/queries.ts`:** `listHighlights(articleId, userId)`.
- **`lib/highlights/actions.ts`:** `addHighlight`, `updateHighlightNote`, `deleteHighlight`.
- **`lib/highlights/inline.ts`:** quote-based inline highlight reapplication over
  sanitized article HTML.
- **`lib/reading/progress.ts`:** `resumeScrollTarget(maxScrollPct)` for resume behavior.
- **UI:** `read/[id]/highlighter.tsx`, `highlights-panel.tsx`,
  `reader-shortcuts.tsx`, `reading-tracker.tsx`, and `library-controls.tsx`.

## Completed Work

- Highlights CRUD + notes.
- Resume-on-open.
- Reader and library shortcuts.
- Inline highlight rendering inside article content.

## Remaining Work

No required work for the shipped scope.

## Database Changes

New `highlights` table (migration `drizzle/0008_lean_leech.sql`). Resume reuses
`articles.max_scroll_pct`.

## API Changes

- Server Actions: `addHighlight`, `updateHighlightNote`, `deleteHighlight`
- `ReadingTracker` accepts `initialScrollPct`

## Known Issues

- Inline highlight matching is quote-based, so repeated passages or heavily
  transformed content may not always map perfectly.

## Future Improvements

- Highlight colors
- Export
- Library-wide highlights view

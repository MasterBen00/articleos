# Reading Studio

## Status

Completed (Slice 10)

## Purpose

Make the reader a real reading tool: capture **highlights & notes**, **resume**
where you left off, and drive the reader with **keyboard shortcuts**.

## Requirements

- Select text → save a highlight; add/edit a note; delete; per-user/per-article.
- Resume scroll to the furthest point previously reached.
- Reader shortcuts (back/star/archive); `/` focuses library search.

## Technical Design

- **Schema:** `highlights` table (`user_id`, `article_id` both cascade, `quote`,
  `note`, `created_at`).
- **`lib/highlights/queries.ts`:** `listHighlights(articleId, userId)`.
- **`lib/highlights/actions.ts`:** `addHighlight` (verifies article ownership),
  `updateHighlightNote`, `deleteHighlight` — all auth-scoped.
- **`lib/reading/progress.ts`:** `resumeScrollTarget(maxScrollPct)` (pure) — the
  document fraction to resume to, or null when <5% / >95%.
- **UI:** `read/[id]/highlighter.tsx` (renders sanitized content; selection →
  floating "Highlight" button → `addHighlight` → `router.refresh()`),
  `highlights-panel.tsx` (list + note edit + delete), `reader-shortcuts.tsx`
  (`u`/`Esc` back, `s` star, `e` archive; ignored while typing); `reading-tracker.tsx`
  gains `initialScrollPct` and scrolls to the resume target on mount;
  `library-controls.tsx` focuses search on `/`.

## Completed Work

- Highlights CRUD + notes; resume-on-open; reader + library shortcuts.
- Unit: `resumeScrollTarget` (in `lib/reading/progress.test.ts`).
- E2E (`scripts/verify-slice10.ts`): add/list/update-note/delete, per-user +
  per-article scoping, cascade with the article.

## Remaining Work

None for Slice 10.

## Database Changes

New `highlights` table (migration `drizzle/0008_lean_leech.sql`). No new article
columns (resume reuses `max_scroll_pct`).

## API Changes

- Server Actions: `addHighlight`, `updateHighlightNote`, `deleteHighlight`.
- `ReadingTracker` accepts `initialScrollPct`.

## Files Created / Modified

- Created: `lib/highlights/{queries,actions}.ts`,
  `app/(app)/read/[id]/{highlighter,highlights-panel,reader-shortcuts}.tsx`,
  `scripts/verify-slice10.ts`
- Modified: `lib/db/schema.ts`, `lib/reading/progress.ts` (+ test),
  `app/(app)/read/[id]/{page,reading-tracker}.tsx`,
  `app/(app)/components/library-controls.tsx`

## Known Issues

- Highlights are shown in a panel (the quote text), not re-rendered inline in the
  article (inline range re-application over sanitized HTML is fragile).

## Future Improvements

- Inline highlight marks; colors; export; library-wide highlights view.

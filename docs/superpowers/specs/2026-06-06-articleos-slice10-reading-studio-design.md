# ArticleOS — Slice 10 Design (Reading Studio)

**Date:** 2026-06-06
**Status:** Approved (user delegated all decisions)

## Goal

Make the reader a real reading tool: capture **highlights & notes**, **resume** at
where you left off, and drive the reader with **keyboard shortcuts**.

## Decisions

| Area | Decision | Why |
|------|----------|-----|
| Highlights | Store the selected text (`quote`) + optional `note` in a `highlights` table; show them in a panel | Robust — no fragile inline DOM range re-application over sanitized HTML |
| Capture | Client selection listener inside the article → floating "Highlight" button → server action | Simple, works with the existing sanitized content |
| Resume | On reader mount, scroll to the furthest point reached (`max_scroll_pct`) | Reuses Slice 4 data; no new column |
| Shortcuts | Reader: `u`/`Esc` back, `s` star, `e` archive; Library: `/` focuses search | Small, discoverable set; reuses existing actions |

## Database changes

New `highlights` table: `id uuid pk`, `user_id uuid → users (cascade)`,
`article_id uuid → articles (cascade)`, `quote text not null`, `note text`,
`created_at timestamptz default now()`.

## Architecture

```
lib/highlights/queries.ts   listHighlights(articleId, userId)
lib/highlights/actions.ts   addHighlight, updateHighlightNote, deleteHighlight (auth)

app/(app)/read/[id]/highlighter.tsx     client: wraps content, selection -> save
app/(app)/read/[id]/highlights-panel.tsx client: list + edit note + delete
app/(app)/read/[id]/reading-tracker.tsx  + resume scroll to initialScrollPct
app/(app)/read/[id]/reader-shortcuts.tsx client: keyboard handler
app/(app)/components/library-controls.tsx  "/" focuses the search input
```

## Behavior

- **Highlight:** select text in the article → a floating "Highlight" button near
  the selection → `addHighlight(articleId, quote)`; it appears in the panel.
- **Panel:** lists quotes; each row can add/edit a note and be deleted.
- **Resume:** `ReadingTracker` gets `initialScrollPct`; on mount (after paint) if
  it's 5–95%, scroll the window to that fraction of the document.
- **Shortcuts (reader):** `u`/`Escape` → `/`; `s` → toggle star; `e` → toggle
  archive (ignored while typing in an input/textarea). A subtle hint is shown.
- **Shortcuts (library):** `/` focuses the search box.

## Testing

- Unit: `lib/reading/progress.ts` already tested; add a pure `resumeScrollTarget`
  helper test (when to resume).
- E2E (`scripts/verify-slice10.ts`): add/list/update-note/delete highlights,
  per-user + per-article scoping, cascade delete with the article.
- Build/lint/typecheck; reader renders highlighter + panel.

## Out of scope

Inline highlight rendering, highlight colors, export, cross-device sync.

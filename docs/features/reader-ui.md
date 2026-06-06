# Reader UI

## Status

Completed (Slice 1)

## Purpose

Let the user save articles, browse their library, and read articles in a clean,
distraction-free view — while recording basic reading behavior ("remember").

## Requirements

- **Library (`/`)**: list saved articles (title, site, excerpt, read/unread
  badge, saved date), newest first. Include an add-URL form.
- **Add-URL form**: posts to `addArticle`; shows pending state and errors;
  refreshes the library on success.
- **Reader (`/read/[id]`)**: render the sanitized article HTML in a readable
  typographic layout; link back to the library.
- **Reading memory**: opening an article records the read (sets `is_read`,
  `first_opened_at` if unset, `last_opened_at = now`, increments `open_count`).
- Empty state when there are no saved articles.

## Technical Design

- **`app/page.tsx`** (Server Component, dynamic): calls
  `listArticles()` and renders the library + `<AddArticleForm/>`.
- **`app/components/add-article-form.tsx`** (Client Component): uses
  `useActionState` with `addArticle` for pending/error UI; resets on success.
- **`app/components/article-card.tsx`**: shadcn `Card` linking to `/read/[id]`.
- **`app/read/[id]/page.tsx`** (Server Component, dynamic): awaits `params`,
  calls `getArticle(id)` (404 via `notFound()` if missing), renders content, and
  records the read.
- **Reading memory recording**: `markOpened(id)` server action in
  `lib/articles/actions.ts`, invoked from the reader on mount via a tiny client
  component (`<RecordOpen/>` using `useEffect`), so a GET render does not mutate
  on every prefetch.
- **`lib/articles/queries.ts`**: `listArticles()`, `getArticle(id)`.

Article body styled with Tailwind typography utilities (manual prose styles in
`globals.css` — no extra plugin needed for Slice 1).

## Implementation Steps

1. Initialize shadcn/ui; add `button`, `input`, `card`.
2. Build queries (`listArticles`, `getArticle`).
3. Build `markOpened` action + `RecordOpen` client component.
4. Build library page, add-article form, article card.
5. Build reader page.
6. Tests: `markOpened` updates memory columns correctly.

## Completed Work

- shadcn/ui initialized; `button`, `input`, `card` added. NOTE: the shadcn init
  for this very new base-ui-based version did not write `lib/utils.ts` or the CSS
  theme tokens, so those were authored manually (`lib/utils.ts` + the full
  neutral theme + reader typography in `app/globals.css`).
- `lib/articles/queries.ts` — `listArticles()` (summary projection) + `getArticle(id)`.
- `lib/articles/actions.ts` — `markOpened(id)` (sets read, first/last opened,
  increments open count).
- `app/page.tsx` — library with add-form, count, empty state, newest-first list.
- `app/components/add-article-form.tsx` — `useActionState`, pending/error/success.
- `app/components/article-card.tsx` — linked card with source, read badge, min-read.
- `app/read/[id]/page.tsx` — reader (awaits `params`, `notFound()` on miss,
  renders sanitized HTML, `generateMetadata`).
- `app/read/[id]/record-open.tsx` — client component firing `markOpened` on mount.
- Updated `app/layout.tsx` metadata to ArticleOS.

## Remaining Work

- None for Slice 1.

## Database Changes

None beyond the `articles` table (see article-ingestion.md). Uses the
reading-memory columns: `is_read`, `first_opened_at`, `last_opened_at`,
`open_count`, and (Slice 4) `total_read_seconds`, `max_scroll_pct`. Slice 4
replaced `record-open.tsx` with `reading-tracker.tsx` (see
reading-behavior-memory.md).

## API Changes

- Server Action: `markOpened(id)` in `lib/articles/actions.ts`.

## Files Created / Modified

- `lib/articles/queries.ts`, `lib/articles/actions.ts`
- `lib/utils.ts`, `components.json`, `components/ui/{button,input,card}.tsx`
- `app/page.tsx`, `app/layout.tsx`, `app/globals.css`
- `app/components/add-article-form.tsx`, `app/components/article-card.tsx`
- `app/read/[id]/page.tsx`, `app/read/[id]/record-open.tsx`

## Known Issues

- (Resolved in Slice 2) Reading memory is now per-user; routes are auth-guarded
  and the library/reader are scoped to the signed-in user.

## Future Improvements

- Time-on-page and scroll-depth tracking (Slice 4).
- Per-user libraries (Slice 2).
- Search / filter / tags.
- Reader typography options (font, width, dark mode toggle).
